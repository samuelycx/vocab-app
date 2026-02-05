// ===== UI更新模块 =====

// 更新学习页面
function updateStudyPage() {
    const counts = VocabManager.getStudyCounts(AppState.settings.dailyGoal);
    
    const newCountEl = document.getElementById('new-words-count');
    const reviewCountEl = document.getElementById('review-words-count');
    const mixedCountEl = document.getElementById('mixed-count');
    const todayLearnedEl = document.getElementById('today-learned');
    const dailyGoalDisplayEl = document.getElementById('daily-goal-display');
    
    if (newCountEl) newCountEl.textContent = counts.new + ' 个新词';
    if (reviewCountEl) reviewCountEl.textContent = counts.review + ' 个待复习';
    if (mixedCountEl) mixedCountEl.textContent = counts.mixed + ' 组';
    if (todayLearnedEl) todayLearnedEl.textContent = StatsManager.todayStats.learned;
    if (dailyGoalDisplayEl) dailyGoalDisplayEl.textContent = AppState.settings.dailyGoal;
    
    updateGameUI();
}

// 更新复习页面
function updateReviewPage() {
    const today = MemoryManager.getTodayReviewCount();
    const tomorrow = MemoryManager.getTomorrowReviewCount();
    const week = MemoryManager.getWeekReviewCount();
    
    const todayEl = document.querySelector('#today-review .review-count');
    const tomorrowEl = document.querySelector('#tomorrow-review .review-count');
    const weekEl = document.querySelector('#week-review .review-count');
    
    if (todayEl) todayEl.textContent = today + ' 个单词';
    if (tomorrowEl) tomorrowEl.textContent = tomorrow + ' 个单词';
    if (weekEl) weekEl.textContent = week + ' 个单词';
}

// 更新错词页面
function updateWrongWordsPage() {
    const wrongCountEl = document.getElementById('wrong-count');
    const wrongTotalEl = document.getElementById('wrong-total');
    
    if (wrongCountEl) wrongCountEl.textContent = VocabManager.wrongWords.length;
    if (wrongTotalEl) wrongTotalEl.textContent = VocabManager.wrongWords.length;
    
    renderWrongWordsList('all');
}

// 渲染错词列表 - 优化DOM操作
function renderWrongWordsList(filter) {
    const list = document.getElementById('wrong-words-list');
    if (!list) return;
    
    let words = [...VocabManager.wrongWords];
    const now = new Date();
    
    if (filter === 'today') {
        words = words.filter(w => new Date(w.wrongDate).toDateString() === now.toDateString());
    }
    
    words.sort((a, b) => new Date(b.wrongDate) - new Date(a.wrongDate));
    
    if (words.length === 0) {
        list.innerHTML = '<p style="text-align:center;color:#999;padding:40px;">没有错词记录</p>';
        return;
    }
    
    // 使用DocumentFragment优化性能
    const fragment = document.createDocumentFragment();
    const today = new Date().toDateString();
    
    words.forEach(w => {
        const wordData = VocabManager.getWord(w.word);
        const meanings = wordData?.meanings?.[0] || '未知';
        const wrongDate = new Date(w.wrongDate);
        const isToday = wrongDate.toDateString() === today;
        
        const itemDiv = document.createElement('div');
        itemDiv.className = 'wrong-word-item';
        itemDiv.innerHTML = `
            <div class="wrong-word-info">
                <div class="wrong-word-text">${w.word}</div>
                <div class="wrong-word-meaning">${meanings}</div>
                <div class="wrong-word-meta">
                    <span class="wrong-count">错误 ${w.count} 次</span>
                    <span class="wrong-date">${isToday ? '今天' : wrongDate.toLocaleDateString()}</span>
                </div>
            </div>
            <button class="btn-small btn-primary" onclick="practiceWord('${w.word}')">练习</button>
        `;
        fragment.appendChild(itemDiv);
    });
    
    // 一次性更新DOM
    list.innerHTML = '';
    list.appendChild(fragment);
}

// 更新统计页面
function updateStatsPage() {
    const stats = StatsManager.totalStats;
    const learnedEl = document.getElementById('total-learned');
    const masteredEl = document.getElementById('total-mastered');
    const timeEl = document.getElementById('total-time');
    const accuracyEl = document.getElementById('accuracy-rate');
    
    if (learnedEl) learnedEl.textContent = stats.totalLearned;
    if (masteredEl) masteredEl.textContent = stats.totalMastered;
    if (timeEl) timeEl.textContent = Math.floor(stats.totalTime / 60) + 'h';
    if (accuracyEl) accuracyEl.textContent = StatsManager.getAccuracy() + '%';
    
    StatsManager.renderHeatmap();
}

// 更新词库概览
function updateVocabOverview() {
    const total = Object.keys(VocabManager.vocabulary).length;
    const learned = Array.from(VocabManager.learningProgress.entries())
        .filter(([_, p]) => p?.learned)
        .length;
    const remaining = total - learned;
    const progressPercent = total > 0 ? Math.round((learned / total) * 100) : 0;
    
    const totalEl = document.getElementById('total-vocab-count');
    const learnedEl = document.getElementById('learned-vocab-count');
    const remainingEl = document.getElementById('remaining-vocab-count');
    const percentEl = document.getElementById('vocab-progress-percent');
    const progressBar = document.getElementById('vocab-progress-bar');
    
    if (totalEl) totalEl.textContent = total;
    if (learnedEl) learnedEl.textContent = learned;
    if (remainingEl) remainingEl.textContent = remaining;
    if (percentEl) percentEl.textContent = progressPercent + '%';
    if (progressBar) progressBar.style.width = progressPercent + '%';
}

// 更新游戏UI
function updateGameUI() {
    const g = AppState.gameState;
    const levelConfig = LEVEL_CONFIG[g.level] || LEVEL_CONFIG[1];
    
    // 更新顶部游戏状态栏
    const existingLevel = document.getElementById('game-level');
    const existingGold = document.getElementById('game-gold');
    const existingCombo = document.getElementById('game-combo');
    
    if (!existingLevel) {
        const header = document.querySelector('.study-header');
        if (header) {
            header.insertAdjacentHTML('afterbegin', `
                <div class="game-stats">
                    <span class="game-stat" id="game-level"><i class="fas fa-star"></i> Lv.${g.level}</span>
                    <span class="game-stat" id="game-gold"><i class="fas fa-coins"></i> ${g.gold}</span>
                    <span class="game-stat" id="game-combo"><i class="fas fa-fire"></i> ${g.combo}连击</span>
                </div>
            `);
        }
    } else {
        if (existingLevel) existingLevel.innerHTML = `<i class="fas fa-star"></i> Lv.${g.level}`;
        if (existingGold) existingGold.innerHTML = `<i class="fas fa-coins"></i> ${g.gold}`;
        if (existingCombo) existingCombo.innerHTML = `<i class="fas fa-fire"></i> ${g.combo}连击`;
    }
    
    // 更新玩家卡片等级
    const playerLevelEl = document.getElementById('player-level');
    if (playerLevelEl) {
        playerLevelEl.innerHTML = `${g.level} <span id="level-title">${levelConfig.icon} ${levelConfig.name}</span>`;
    }
    
    // 更新今日金币
    const todayGoldEl = document.getElementById('player-today-gold');
    if (todayGoldEl) todayGoldEl.textContent = `+${g.todayGold}`;
    
    // 更新头像框样式
    const avatar = document.querySelector('.player-avatar');
    if (avatar) {
        avatar.className = Gamification.hasPerk('avatar_frame') 
            ? 'player-avatar avatar-frame-gold' 
            : 'player-avatar';
    }
}

// 更新个人主页
function updateProfilePage() {
    const userStats = AppState.userStats;
    const levelConfig = LEVEL_CONFIG[userStats.level] || LEVEL_CONFIG[1];
    
    // 更新用户信息
    document.getElementById('profile-username').textContent = '用户昵称'; // 实际应该从用户数据中获取
    document.getElementById('profile-level-icon').textContent = levelConfig.icon;
    document.getElementById('profile-level-name').textContent = levelConfig.name;
    
    // 更新XP信息
    document.getElementById('profile-current-xp').textContent = userStats.xp;
    document.getElementById('profile-next-xp').textContent = levelConfig.xp || 0;
    
    // 更新进度条
    const nextLevelXP = LEVEL_CONFIG[userStats.level + 1]?.xp || 10000;
    const progress = Math.min(100, (userStats.xp / nextLevelXP) * 100);
    document.getElementById('profile-xp-bar').style.width = progress + '%';
    
    // 更新统计数据
    document.getElementById('profile-total-learned').textContent = StatsManager.totalStats.totalLearned;
    document.getElementById('profile-total-mastered').textContent = StatsManager.totalStats.totalMastered;
    document.getElementById('profile-streak-days').textContent = StatsManager.streakDays;
    
    // 更新等级信息
    document.getElementById('current-level-icon').textContent = levelConfig.icon;
    document.getElementById('current-level-name').textContent = levelConfig.name;
    document.getElementById('current-level-desc').textContent = levelConfig.description;
    
    // 更新等级进度
    const progressText = document.getElementById('progress-text');
    if (nextLevelXP > 0) {
        const remainingXP = nextLevelXP - userStats.xp;
        progressText.textContent = `距离下一等级还需 ${remainingXP} XP`;
        document.getElementById('level-progress-bar').style.width = progress + '%';
    } else {
        progressText.textContent = '已达到最高等级';
        document.getElementById('level-progress-bar').style.width = '100%';
    }
    
    // 更新成就列表
    updateProfileAchievements();
}

// 更新个人主页成就列表
function updateProfileAchievements() {
    const achievementsContainer = document.getElementById('profile-achievements');
    const earned = AppState.userStats.earnedAchievements || [];
    
    if (earned.length === 0) {
        achievementsContainer.innerHTML = '<div class="achievement-placeholder">暂无成就</div>';
        return;
    }
    
    const achievementsHTML = earned.map(key => {
        const config = ACHIEVEMENTS_CONFIG[key];
        if (!config) return '';
        return `
            <div class="achievement-card">
                <div class="achievement-icon">${config.icon}</div>
                <div class="achievement-info">
                    <div class="achievement-name">${config.name}</div>
                    <div class="achievement-desc">${config.desc}</div>
                </div>
            </div>
        `;
    }).join('');
    
    achievementsContainer.innerHTML = achievementsHTML;
}

// 更新UI（汇总）
function updateUI() {
    updateStudyPage();
    updateWrongWordsPage();
    updateVocabOverview();
    updateGameUI();
    updateProfilePage(); // 添加个人主页更新
}
