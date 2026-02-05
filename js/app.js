// ===== 主入口模块 =====

// 学习模式常量
const STUDY_MODES = {
    NEW: 'new',
    REVIEW: 'review',
    MIXED: 'mixed'
};

// 初始化应用
function initApp() {
    // 先初始化统计（必须在UI更新之前）
    initStats();
    // 再初始化状态
    initState();
    // 最后更新UI
    updateUI();
    updateGameUI();
}

// 初始化统计
function initStats() {
    StatsManager.init();
}

// 学习队列数量
function getStudyQueue(mode, count) {
    const today = new Date().toDateString();
    
    // 完全未学的单词
    const unlearned = Object.keys(VocabManager.vocabulary).filter(w => !VocabManager.learningProgress.has(w));
    
    // 今天已学的新词
    const learnedToday = Array.from(VocabManager.learningProgress.entries())
        .filter(([w, p]) => p.lastLearnedDate === today)
        .map(([w]) => w);
    
    // 过滤掉今天已学的新词
    const remainingNewWords = unlearned.filter(w => !learnedToday.includes(w));
    
    const review = MemoryManager.getDueWords();
    
    let queue = [];
    switch(mode) {
        case STUDY_MODES.NEW:
            queue = remainingNewWords.slice(0, count);
            break;
        case STUDY_MODES.REVIEW:
            queue = review.slice(0, count);
            break;
        case STUDY_MODES.MIXED:
            const half = Math.floor(count / 2);
            queue = [...remainingNewWords.slice(0, half), ...review.slice(0, half)];
            break;
    }
    return queue;
}

// 学习数量统计
function getStudyCounts(dailyGoal) {
    const today = new Date().toDateString();
    const total = Object.keys(VocabManager.vocabulary).length;
    const unlearned = Object.keys(VocabManager.vocabulary).filter(w => !VocabManager.learningProgress.has(w));
    const learnedToday = Array.from(VocabManager.learningProgress.entries())
        .filter(([w, p]) => p.lastLearnedDate === today)
        .map(([w]) => w);
    const remainingNewWords = Math.max(0, dailyGoal - learnedToday.length);
    const actualNewCount = Math.min(unlearned.length, remainingNewWords);
    const reviewCount = MemoryManager.getDueWords().length;
    
    return {
        new: actualNewCount,
        review: reviewCount,
        mixed: Math.min(Math.floor(dailyGoal / 2), Math.min(unlearned.length, reviewCount))
    };
}

// 开始学习
function startLearning(mode) {
    AppState.studyMode = mode;
    AppState.currentIndex = 0;
    AppState.sessionStats = { total: 0, correct: 0, perfect: true };
    
    // 每日首次奖励
    const today = new Date().toDateString();
    if (AppState.user.lastStudyDate !== today) {
        AppState.user.gold += GOLD_CONFIG.dailyBonus;
        AppState.user.todayGold += GOLD_CONFIG.dailyBonus;
        AppState.user.lastStudyDate = today;
        setTimeout(() => {
            alert(`🎁 每日首次学习奖励 +${GOLD_CONFIG.dailyBonus} 金币！`);
        }, 100);
    }
    
    AppState.wordQueue = getStudyQueue(mode, AppState.settings.dailyGoal);
    
    if (AppState.wordQueue.length === 0) {
        alert('没有可学习的单词！');
        return;
    }
    
    document.getElementById('study-modal').classList.add('active');
    unlockAudio();
    updateGameUI();
    saveState();
    showNextWord();
}

// 解锁音频 - 优化内存使用
let audioUnlocked = false;
function unlockAudio() {
    if (audioUnlocked) return;
    
    const silent = new SpeechSynthesisUtterance('');
    silent.volume = 0;
    speechSynthesis.speak(silent);
    audioUnlocked = true;
}

// 显示下一个单词
function showNextWord() {
    if (AppState.currentIndex >= AppState.wordQueue.length) {
        finishSession();
        return;
    }
    
    const word = AppState.wordQueue[AppState.currentIndex];
    const wordData = VocabManager.getWord(word);
    window.currentWordData = wordData;
    
    document.getElementById('current-word').textContent = word;
    document.getElementById('current-phonetic').textContent = wordData?.phonetic || '';
    
    const options = generateOptions(wordData);
    window.correctAnswer = options[0];
    const shuffledOptions = shuffleArray([...options]);
    
    const example = wordData?.examples?.[0]
        ? `<div class="question-example">"${wordData.examples[0]}"</div>`
        : '';
    
    const exampleArea = document.getElementById('question-example-area');
    const optionsArea = document.getElementById('options-area');
    
    exampleArea.innerHTML = example;
    
    const optionsContainer = document.createElement('div');
    optionsContainer.className = 'options-container';
    optionsContainer.id = 'options-container';
    
    shuffledOptions.forEach((opt, i) => {
        const button = document.createElement('button');
        button.className = 'option-btn';
        button.dataset.meaning = opt;
        button.onclick = () => selectOption(button);
        button.innerHTML = `
            <span class="option-letter">${String.fromCharCode(65 + i)}</span>
            ${opt}
        `;
        optionsContainer.appendChild(button);
    });
    
    optionsArea.innerHTML = '';
    optionsArea.appendChild(optionsContainer);
    
    // 更新进度
    document.getElementById('current-progress').textContent =
        `${AppState.currentIndex + 1}/${AppState.wordQueue.length}`;
    
    const progressBar = document.getElementById('study-progress-bar');
    const progressPercent = document.getElementById('progress-percentage');
    const progressPercentValue = Math.round((AppState.currentIndex / AppState.wordQueue.length) * 100);
    
    if (progressBar) progressBar.style.width = `${progressPercentValue}%`;
    if (progressPercent) progressPercent.textContent = `${progressPercentValue}%`;
    
    const showBtn = document.getElementById('show-answer-btn');
    if (showBtn) showBtn.style.display = 'none';

    // 自动发音
    if (AppState.settings.autoPronounce) {
        setTimeout(() => pronounceWord(), 300);
    }
}

// 生成选项
function generateOptions(wordData) {
    if (!wordData?.meanings || wordData.meanings.length === 0) return ['未知'];
    
    const correct = wordData.meanings[0];
    const others = safeOperation(() => Object.values(VocabManager.vocabulary)
        .filter(v => v?.meanings?.[0] && v.meanings[0] !== correct)
        .map(v => v.meanings[0]), []);
    
    const distractors = shuffleArray(others).slice(0, 3);
    return [correct, ...distractors];
}

// 随机打乱数组
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// 选择选项 - 优化动画和用户体验
function selectOption(btn) {
    const selected = btn.dataset.meaning;
    const isCorrect = selected === window.correctAnswer;
    const feedback = document.getElementById('answer-feedback');
    const options = document.querySelectorAll('.option-btn');
    const word = AppState.wordQueue[AppState.currentIndex];
    const wordData = window.currentWordData;
    
    // 添加选择动画
    btn.style.transform = 'scale(0.95)';
    setTimeout(() => {
        btn.style.transform = '';
    }, 100);
    
    options.forEach(opt => {
        opt.disabled = true;
        if (opt.dataset.meaning === window.correctAnswer) {
            opt.classList.add('correct');
            // 添加正确答案动画
            opt.style.animation = 'correctPulse 0.5s ease-out';
        } else if (opt === btn && !isCorrect) {
            opt.classList.add('wrong');
            // 添加错误答案动画
            opt.style.animation = 'wrongShake 0.5s ease-out';
        }
    });
    
    feedback.style.display = 'block';
    feedback.style.opacity = '0';
    
    const rootInfo = wordData?.mnemonic || '';
    
    if (isCorrect) {
        feedback.innerHTML = `<div class="feedback-correct"><i class="fas fa-check-circle"></i> 正确！${rootInfo ? `<p style="color:#5c6bc0;">📖 ${rootInfo}</p>` : ''}</div>`;
        
        Gamification.incrementCombo();
        const { gold, bonus } = Gamification.calculateGold(true);
        const xpEarned = Gamification.calculateXP(true);
        
        Gamification.addGold(gold);
        const levelResult = Gamification.addXP(xpEarned);
        
        Gamification.showRewardAnimation(gold, xpEarned, levelResult);
        AppState.sessionStats.total++;
        AppState.sessionStats.correct++;
        
        // 记录学习
        StatsManager.recordStudy(word, 'good');
        MemoryManager.recordReview(word, 'good');
        
    } else {
        feedback.innerHTML = `<div class="feedback-wrong"><i class="fas fa-times-circle"></i> 错误<p>正确答案是：<strong>${window.correctAnswer}</strong></p>${rootInfo ? `<p style="color:#5c6bc0;">📖 ${rootInfo}</p>` : ''}</div>`;
        
        Gamification.resetCombo();
        AppState.sessionStats.perfect = false;
        VocabManager.addWrongWord(word);
        
        AppState.sessionStats.total++;
    }
    
    // 渐入反馈动画
    setTimeout(() => {
        feedback.style.transition = 'opacity 0.3s ease-in';
        feedback.style.opacity = '1';
    }, 100);
    
    AppState.currentIndex++;
    updateGameUI();
    setTimeout(() => showNextWord(), 2000);
}

// 完成学习
function finishSession() {
    document.getElementById('study-modal').classList.remove('active');
    
        const completeModal = document.getElementById('complete-modal');
        if (!completeModal.classList.contains('active')) {
            const u = AppState.user;
            document.getElementById('complete-count').textContent = AppState.sessionStats.total;
            document.getElementById('complete-accuracy').textContent = 
                AppState.sessionStats.total > 0
                    ? Math.round((AppState.sessionStats.correct / AppState.sessionStats.total) * 100) + '%'
                    : '0%';
            
            const gameStatsHtml = `
                <div class="game-summary" style="display:flex;justify-content:center;gap:32px;margin:24px 0;">
                    <div style="text-align:center;"><div style="font-size:32px;font-weight:bold;color:#ffd700;">${u.gold}</div><div style="font-size:14px;color:#666;">本次获得金币</div></div>
                    <div style="text-align:center;"><div style="font-size:32px;font-weight:bold;color:#5c6bc0;">${u.xp}</div><div style="font-size:14px;color:#666;">本次获得经验</div></div>
                    <div style="text-align:center;"><div style="font-size:32px;font-weight:bold;color:#ff7043;">${u.maxCombo}</div><div style="font-size:14px;color:#666;">最高连击</div></div>
                </div>
            `;
        
        const existingStats = document.querySelector('.game-summary');
        if (existingStats) existingStats.remove();
        
        const h2 = completeModal.querySelector('h2');
        h2.insertAdjacentHTML('afterend', gameStatsHtml);
        
        Gamification.checkAchievements();
        
        completeModal.classList.add('active');
        saveState();
    } else {
        completeModal.classList.remove('active');
        const existingStats = document.querySelector('.game-summary');
        if (existingStats) existingStats.remove();
    }
}

// 继续学习
function continueLearning() {
    document.getElementById('complete-modal').classList.remove('active');
    startLearning(AppState.studyMode || STUDY_MODES.MIXED);
}

// 关闭学习弹窗
function closeStudyModal() {
    document.getElementById('study-modal').classList.remove('active');
    saveState();
}

// 开始复习
function startReview() {
    const reviewWords = MemoryManager.getDueWords();
    if (reviewWords.length === 0) {
        alert('今天没有需要复习的单词！');
        return;
    }
    const limit = AppState.settings.dailyGoal;
    AppState.wordQueue = reviewWords.slice(0, limit);
    AppState.currentIndex = 0;
    AppState.studyMode = STUDY_MODES.REVIEW;
    document.getElementById('study-modal').classList.add('active');
    showNextWord();
}

// 练习单词
function practiceWord(word) {
    AppState.wordQueue = [word];
    AppState.currentIndex = 0;
    AppState.studyMode = 'practice';
    document.getElementById('study-modal').classList.add('active');
    showNextWord();
}

// 清除错词
function clearAllWrongWords() {
    if (confirm('确定清空所有错词记录吗？')) {
        VocabManager.wrongWords = [];
        saveState();
        updateWrongWordsPage();
    }
}

// 导出错词
function exportWrongWords() {
    const data = JSON.stringify(VocabManager.wrongWords, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wrong-words.json';
    a.click();
    URL.revokeObjectURL(url);
}

// 导入词库
function importVocabulary(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const data = safeOperation(() => JSON.parse(e.target.result));
        if (data) {
            VocabManager.importFromJSON(data);
            alert('词库导入成功！');
            updateVocabOverview();
        } else {
            alert('词库导入失败：无效的JSON格式');
        }
    };
    reader.onerror = () => {
        console.error('文件读取错误');
        alert('文件读取失败');
    };
    reader.readAsText(file);
}

// 发音测试
function testVoice(lang) {
    const text = 'Hello world';
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9;
    speechSynthesis.speak(utterance);
}

// 发音 - 优化用户体验
function pronounceWord() {
    const wordElement = document.getElementById('current-word');
    if (!wordElement) return;
    
    const word = wordElement.textContent;
    if (!word || word === '-') return;
    
    // 停止当前发音
    speechSynthesis.cancel();
    
    // 创建发音并添加事件监听
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = AppState.settings.voice || 'en-US';
    utterance.rate = AppState.settings.voiceRate || 0.9;
    
    utterance.onstart = () => {
        wordElement.style.color = '#5c6bc0';
    };
    
    utterance.onend = () => {
        wordElement.style.color = '';
    };
    
    utterance.onerror = (event) => {
        console.warn('发音失败:', event.error);
        wordElement.style.color = '#ff5252';
    };
    
    speechSynthesis.speak(utterance);
}

// 重置所有数据
function resetAllData() {
    if (confirm('确定重置所有数据吗？这将清除所有学习进度、统计和设置。')) {
        localStorage.removeItem('vocabAppState');
        localStorage.removeItem('vocabStats');
        location.reload();
    }
}

// 全局函数暴露
window.startLearning = startLearning;
window.finishSession = finishSession;
window.continueLearning = continueLearning;
window.closeStudyModal = closeStudyModal;
window.startReview = startReview;
window.practiceWord = practiceWord;
window.clearAllWrongWords = clearAllWrongWords;
window.exportWrongWords = exportWrongWords;
window.testVoice = testVoice;
window.pronounceWord = pronounceWord;
window.resetAllData = resetAllData;
window.selectOption = selectOption;
window.getStudyCounts = getStudyCounts;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', initApp);
