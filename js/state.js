// ===== 状态管理模块 =====

// 统一状态管理
const AppState = {
    currentPage: 'study',
    studyMode: null,
    wordQueue: [],
    currentIndex: 0,
    sessionStats: { total: 0, correct: 0, streak: 0, combo: 0, perfect: true },
    // 统一用户状态，避免冗余
    user: {
        level: 1,
        xp: 0,
        gold: 0,
        totalXP: 0,
        totalGold: 0,
        combo: 0,
        maxCombo: 0,
        todayGold: 0,
        lastStudyDate: null,
        streakDays: 0,
        earnedAchievements: [],
        unlockedPerks: [],
        titles: []
    },
    settings: {
        dailyGoal: 20,
        autoPronounce: true,
        voiceRate: 0.9,
        voice: 'en-US'
    }
};

// 初始化
function initState() {
    loadState();
    checkDailyReset();
    bindEvents();
}

// 检查每日重置
function checkDailyReset() {
    const today = new Date().toDateString();
    const lastStudyDate = localStorage.getItem('vocabLastStudyDate');
    
    if (lastStudyDate !== today) {
        // 新的一天，重置今日金币
        if (lastStudyDate) {
            AppState.gameState.todayGold = 0;
        }
        localStorage.setItem('vocabLastStudyDate', today);
    }
}

// 安全操作包装器
const safeOperation = (fn, fallback = null) => {
    try {
        return fn();
    } catch (error) {
        console.error('操作失败:', error);
        return fallback;
    }
};

// 加载状态
function loadState() {
    const saved = localStorage.getItem('vocabAppState');
    if (saved) {
        const parsed = safeOperation(() => JSON.parse(saved), {});
        
        // 恢复设置
        AppState.settings = { 
            ...AppState.settings, 
            ...parsed.settings,
            autoPronounce: parsed.settings?.autoPronounce ?? true,
            dailyGoal: parsed.settings?.dailyGoal ?? AppState.settings.dailyGoal
        };
        
        // 恢复统一用户状态
        if (parsed.user) {
            AppState.user = {
                ...AppState.user,
                ...parsed.user
            };
        }
        // 兼容旧版本数据结构
        else if (parsed.gameState) {
            AppState.user.gold = parsed.gameState.gold || 0;
            AppState.user.xp = parsed.gameState.xp || 0;
            AppState.user.level = parsed.gameState.level || 1;
            AppState.user.maxCombo = parsed.gameState.maxCombo || 0;
            AppState.user.todayGold = parsed.gameState.todayGold || 0;
            AppState.user.lastStudyDate = parsed.gameState.lastStudyDate || null;
            AppState.user.unlockedPerks = parsed.gameState.unlockedPerks || [];
        }
        
        // 兼容旧版本统计数据
        if (parsed.userStats) {
            AppState.user = {
                ...AppState.user,
                ...parsed.userStats
            };
        }
        
        // 恢复词汇进度
        if (parsed.learningProgress) {
            // Convert plain object to Map
            for (const [key, value] of Object.entries(parsed.learningProgress)) {
                VocabManager.learningProgress.set(key, value);
            }
        } else {
            VocabManager.learningProgress = new Map();
        }
        } else {
            VocabManager.learningProgress = new Map();
        }
    }
}

// 保存状态
function saveState() {
    safeOperation(() => {
        localStorage.setItem('vocabAppState', JSON.stringify({
            settings: AppState.settings,
            user: AppState.user,
            wrongWords: VocabManager.wrongWords,
            learningProgress: Object.fromEntries(VocabManager.learningProgress)
        }));
    });
}

// 切换页面
function switchPage(pageName) {
    // 隐藏所有页面
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    
    // 显示目标页面
    const targetPage = document.getElementById(`${pageName}-page`);
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // 更新导航状态
    const navItem = document.querySelector(`.nav-item[data-page="${pageName}"]`);
    if (navItem) {
        navItem.classList.add('active');
    }
    
    // 更新页面内容
    AppState.currentPage = pageName;
    updatePageContent(pageName);
}

// 更新页面内容
function updatePageContent(pageName) {
    switch(pageName) {
        case 'study':
            updateStudyPage();
            break;
        case 'review':
            updateReviewPage();
            break;
        case 'wrong-words':
            updateWrongWordsPage();
            break;
        case 'stats':
            updateStatsPage();
            break;
        case 'word-book':
            updateVocabOverview();
            break;
        case 'profile':
            updateProfilePage();
            break;
    }
}

// 绑定事件
function bindEvents() {
    // 导航切换
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => switchPage(item.dataset.page));
    });

    // 每日学习目标变更
    document.getElementById('daily-goal').addEventListener('change', (e) => {
        AppState.settings.dailyGoal = parseInt(e.target.value);
        updateStudyPage();
        saveState();
    });

    // 发音设置变更
    document.getElementById('auto-pronounce').addEventListener('change', (e) => {
        AppState.settings.autoPronounce = e.target.checked;
        saveState();
    });
}

// 全局函数暴露
window.initState = initState;