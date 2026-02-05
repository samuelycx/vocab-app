// ===== 艾宾浩斯记忆曲线模块 =====

const MemoryManager = {
    // 复习间隔（天）
    intervals: [1, 3, 7, 14, 30, 60],

    // 记录复习
    recordReview(word, result) {
        if (!VocabManager.learningProgress.has(word)) {
            VocabManager.learningProgress.set(word, { learned: true, reviews: [], ease: 2.5 });
        }
        
        const progress = VocabManager.learningProgress.get(word);
        const now = new Date();
        
        // 记录复习结果
        progress.reviews.push({
            date: now.toISOString(),
            result: result
        });
        
        // 计算Ease因子（简化版SM-2算法）
        let quality;
        switch(result) {
            case 'difficult': quality = 0; break;
            case 'hard': quality = 3; break;
            case 'good': quality = 4; break;
            case 'easy': quality = 5; break;
            case 'mastered': quality = 5; break;
            default: quality = 3;
        }
        
        const previousEase = progress.ease || 2.5;
        progress.ease = previousEase + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
        progress.ease = Math.max(1.3, Math.min(2.5, progress.ease));
        
        // 计算下次复习时间
        const interval = this.calculateInterval(progress);
        const nextReview = new Date();
        nextReview.setDate(nextReview.getDate() + interval);
        progress.nextReview = nextReview.toISOString();
        
        // 保存状态
        saveState();
    },

    // 计算复习间隔
    calculateInterval(progress) {
        const reviews = progress.reviews || [];
        const ease = progress.ease || 2.5;
        
        if (reviews.length === 0) return this.intervals[0];
        if (reviews.length === 1) return this.intervals[1];
        if (reviews.length === 2) return this.intervals[2];
        
        // Ease因子调整
        const adjustedInterval = this.intervals[reviews.length - 1] * ease;
        
        // 限制最大间隔
        return Math.min(adjustedInterval, this.intervals[this.intervals.length - 1]);
    },

    // 获取到期应复习的单词
    getDueWords() {
        const now = new Date();
        const dueWords = [];
        
        for (const [word, progress] of Object.entries(VocabManager.learningProgress)) {
            if (!progress.nextReview) continue;
            
            const nextReview = new Date(progress.nextReview);
            if (nextReview <= now) {
                dueWords.push(word);
            }
        }
        
        // 随机打乱
        return dueWords.sort(() => Math.random() - 0.5);
    },

    // 获取今日复习数量
    getTodayReviewCount() {
        return this.getDueWords().length;
    },

    // 获取明日复习数量
    getTomorrowReviewCount() {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        
        const tomorrowEnd = new Date(tomorrow);
        tomorrowEnd.setDate(tomorrowEnd.getDate() + 1);
        
        let count = 0;
        for (const progress of Object.values(VocabManager.learningProgress)) {
            if (!progress.nextReview) continue;
            
            const nextReview = new Date(progress.nextReview);
            if (nextReview >= tomorrow && nextReview < tomorrowEnd) {
                count++;
            }
        }
        return count;
    },

    // 获取本周复习数量
    getWeekReviewCount() {
        const now = new Date();
        const weekEnd = new Date();
        weekEnd.setDate(weekEnd.getDate() + 7);
        
        let count = 0;
        for (const progress of Object.values(VocabManager.learningProgress)) {
            if (!progress.nextReview) continue;
            
            const nextReview = new Date(progress.nextReview);
            if (nextReview >= now && nextReview <= weekEnd) {
                count++;
            }
        }
        return count;
    }
};

window.MemoryManager = MemoryManager;
