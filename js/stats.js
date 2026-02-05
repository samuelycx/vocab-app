// ===== 统计系统模块 =====

const StatsManager = {
    totalStats: {
        totalLearned: 0,
        totalMastered: 0,
        totalReviews: 0,
        totalTime: 0,
        dailyData: {},
        heatmap: {},
        streakDays: 0
    },

    // 初始化
    init() {
        try {
            const saved = localStorage.getItem('vocabStats');
            if (saved) {
                const data = JSON.parse(saved);
                this.totalStats = data;
                this.streakDays = data.streakDays || 0;
            }
            this.checkStreak();
        } catch (err) {
            console.warn('统计初始化失败，使用默认设置:', err);
            this.totalStats = {
                totalLearned: 0,
                totalMastered: 0,
                totalTime: 0,
                dailyData: {},
                heatmap: {}
            };
            this.streakDays = 0;
        }
    },

    // 保存统计 - 防抖优化
    let saveTimeout;
    saveStats() {
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(() => {
            try {
                localStorage.setItem('vocabStats', JSON.stringify(this.totalStats));
            } catch (err) {
                console.error('保存统计失败:', err);
            }
        }, 1000);
    },

    // 更新连续学习天数
    updateStreak() {
        const today = new Date().toDateString();
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        
        if (this.totalStats.heatmap[today]) {
            // 今天已经学过
            if (this.totalStats.heatmap[yesterday]) {
                // 昨天也学过，连续
                this.totalStats.streakDays = this.totalStats.heatmap[yesterday].streak || 1;
            } else {
                // 昨天没学，从头开始
                this.totalStats.streakDays = 1;
            }
            this.totalStats.heatmap[today].streak = this.totalStats.streakDays;
        } else {
            // 今天还没学
            if (this.totalStats.heatmap[yesterday]) {
                // 昨天学了，等于昨天的连续
                this.totalStats.streakDays = this.totalStats.heatmap[yesterday].streak || 1;
            } else {
                // 昨天也没学，断了
                this.totalStats.streakDays = 0;
            }
        }
    },

    // 获取今日统计
    get todayStats() {
        const today = new Date().toDateString();
        return this.totalStats.dailyData[today] || { learned: 0, reviews: 0, time: 0, correct: 0, total: 0 };
    },

    // 记录学习
    recordStudy(word, result) {
        const today = new Date().toDateString();
        if (!this.totalStats.dailyData[today]) {
            this.totalStats.dailyData[today] = { learned: 0, reviews: 0, time: 0, correct: 0, total: 0 };
        }
        
        const stats = this.totalStats.dailyData[today];
        stats.total++;
        if (result === 'good' || result === 'easy' || result === 'mastered') stats.correct++;
        
        if (!VocabManager.learningProgress.has(word) || !VocabManager.learningProgress.get(word)?.learned) {
            stats.learned++;
            this.totalStats.totalLearned++;
            
            // 标记为已学
            if (!VocabManager.learningProgress.has(word)) {
                VocabManager.learningProgress.set(word, { learned: true, reviews: [], ease: 2.5, lastLearnedDate: today });
            } else {
                const progress = VocabManager.learningProgress.get(word);
                progress.learned = true;
                progress.lastLearnedDate = today;
            }
        }
        
        // 统计掌握数量
        const mastered = Array.from(VocabManager.learningProgress.values()).filter(p => p.ease >= 2.3).length;
        this.totalStats.totalMastered = mastered;
        
        // 更新热力图
        if (!this.totalStats.heatmap[today]) {
            this.totalStats.heatmap[today] = 0;
        }
        this.totalStats.heatmap[today]++;
        this.updateStreak();
        this.saveStats();
    },

    // 记录复习
    recordReview(word, result) {
        const today = new Date().toDateString();
        if (!this.totalStats.dailyData[today]) {
            this.totalStats.dailyData[today] = { learned: 0, reviews: 0, time: 0, correct: 0, total: 0 };
        }
        
        const stats = this.totalStats.dailyData[today];
        stats.reviews++;
        if (result === 'good' || result === 'easy' || result === 'mastered') stats.correct++;
        this.totalStats.totalReviews++;
        
        if (!this.totalStats.heatmap[today]) {
            this.totalStats.heatmap[today] = { count: 0, streak: this.totalStats.streakDays };
        }
        
        this.updateStreak();
        this.saveStats();
    },

    // 检查每日重置
    checkDailyReset() {
        // 每次加载时更新连续天数
        this.updateStreak();
    },

    // 获取准确率
    getAccuracy() {
        const stats = this.todayStats;
        if (stats.total === 0) return 0;
        return Math.round((stats.correct / stats.total) * 100);
    },

    // 渲染热力图
    renderHeatmap() {
        const container = document.getElementById('heatmap');
        if (!container) return;
        
        const today = new Date();
        const html = [];
        
        for (let i = 364; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            const count = this.totalStats.heatmap[dateStr]?.count || 0;
            
            let level = 0;
            if (count >= 50) level = 5;
            else if (count >= 30) level = 4;
            else if (count >= 20) level = 3;
            else if (count >= 10) level = 2;
            else if (count >= 1) level = 1;
            
            html.push(`<div class="heatmap-cell level-${level}" title="${dateStr}: ${count} 词"></div>`);
        }
        
        container.innerHTML = html.join('');
    }
};

// 全局函数别名（兼容旧代码）
window.StatsManager = StatsManager;
