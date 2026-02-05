// ===== 游戏化系统模块 =====

// 等级配置 - 优化后的更合理的等级体系
const LEVEL_CONFIG = {
    1: { name: '新手', icon: '🌱', xp: 0, description: '初学者' },
    2: { name: '探索者', icon: '🧭', xp: 50, description: '开始探索词汇世界' },
    3: { name: '学习者', icon: '📖', xp: 150, description: '掌握了基础知识' },
    4: { name: '进阶者', icon: '📈', xp: 300, description: '词汇量稳步增长' },
    5: { name: '精通者', icon: '🎓', xp: 600, description: '词汇运用自如' },
    6: { name: '专家', icon: '🧠', xp: 1200, description: '词汇大师' },
    7: { name: '学者', icon: '📚', xp: 2500, description: '博学多才' },
    8: { name: '达者', icon: '🌟', xp: 5000, description: '词汇通透' }
};

// 权益配置
// 成就配置
const ACHIEVEMENTS_CONFIG = {
    // 学习成就
    first_word: { name: '起步', icon: '🎯', desc: '完成第一个单词', condition: () => StatsManager.totalStats.totalLearned >= 1, xp: 10 },
    ten_words: { name: '小试牛刀', icon: '💪', desc: '学习10个单词', condition: () => StatsManager.totalStats.totalLearned >= 10, xp: 20 },
    hundred_words: { name: '百词斩', icon: '📚', desc: '学习100个单词', condition: () => StatsManager.totalStats.totalLearned >= 100, xp: 50 },
    five_hundred: { name: '词汇达人', icon: '🏅', desc: '学习500个单词', condition: () => StatsManager.totalStats.totalLearned >= 500, xp: 100 },
    thousand_words: { name: '千词王', icon: '👑', desc: '学习1000个单词', condition: () => StatsManager.totalStats.totalLearned >= 1000, xp: 200 },
    
    // 习惯成就
    seven_days: { name: '七日坚持', icon: '📅', desc: '连续学习7天', condition: () => StatsManager.streakDays >= 7, xp: 30 },
    thirty_days: { name: '月度学霸', icon: '📆', desc: '连续学习30天', condition: () => StatsManager.streakDays >= 30, xp: 100 },
    hundred_days: { name: '百日战神', icon: '🔥', desc: '连续学习100天', condition: () => StatsManager.streakDays >= 100, xp: 300 },
    
    // 准确成就
    perfect_10: { name: '十全十美', icon: '✨', desc: '单次练习10词全对', condition: () => false, xp: 20, manualCheck: true },
    perfect_20: { name: '完美主义', icon: '💎', desc: '单次练习20词全对', condition: () => false, xp: 50, manualCheck: true },
    
    // 连击成就
    combo_5: { name: '连战连胜', icon: '⚡', desc: '达成5连击', condition: () => AppState.userStats.maxCombo >= 5, xp: 15 },
    combo_10: { name: '势如破竹', icon: '🌟', desc: '达成10连击', condition: () => AppState.userStats.maxCombo >= 10, xp: 30 },
    combo_20: { name: '无敌是多么寂寞', icon: '🦁', desc: '达成20连击', condition: () => AppState.userStats.maxCombo >= 20, xp: 80 },
    
    // 复习成就
    review_master: { name: '温故知新', icon: '📖', desc: '完成100次复习', condition: () => StatsManager.totalStats.totalReviews >= 100, xp: 40 }
};

// XP配置 - 更合理的经验值获取
const XP_CONFIG = {
    // 学习相关XP
    learnWord: 10,          // 学习一个新词
    reviewWord: 5,          // 复习一个单词
    perfectSession: 20,     // 完美会话（全对）
    comboBonus: 2,          // 连击奖励（每连击+2XP）
    
    // 成就相关XP
    achievementUnlock: 50,  // 解锁成就
    dailyStreak: 15,        // 连续学习奖励
    
    // 挑战相关XP
    challengeComplete: 100, // 完成挑战任务
    leaderboardPlacement: 30 // 排行榜排名奖励
};

// 游戏化管理器
const Gamification = {
    // 检查是否有某权益
    hasPerk(perkName) {
        return AppState.userStats.unlockedPerks.includes(perkName);
    },

    // 解锁新权益
    unlockNewPerks(oldLevel, newLevel) {
        const perks = AppState.userStats.unlockedPerks;
        for (let lvl = oldLevel + 1; lvl <= newLevel; lvl++) {
            const config = LEVEL_CONFIG[lvl];
            if (config?.perk && !perks.includes(config.perk)) {
                perks.push(config.perk);
            }
        }
    },

    // 计算等级
    calculateLevel(xp) {
        let level = 1;
        for (let lvl = 8; lvl >= 1; lvl--) {
            if (xp >= LEVEL_CONFIG[lvl]?.xp) {
                level = lvl;
                break;
            }
        }
        return level;
    },

    // 检查升级
    checkLevelUp() {
        const oldLevel = AppState.userStats.level;
        const newLevel = this.calculateLevel(AppState.userStats.xp);
        
        if (newLevel > oldLevel) {
            AppState.userStats.level = newLevel;
            this.unlockNewPerks(oldLevel, newLevel);
            return { leveledUp: true, oldLevel, newLevel };
        }
        return { leveledUp: false, oldLevel, newLevel };
    },

    // 计算XP奖励
    calculateXP(isNewWord) {
        return isNewWord ? XP_CONFIG.learnWord : XP_CONFIG.reviewWord;
    },

    // 添加XP
    addXP(amount) {
        AppState.userStats.xp += amount;
        AppState.userStats.totalXP += amount;
        return this.checkLevelUp();
    },

    // 显示升级通知
    showLevelUpNotification(oldLvl, newLvl) {
        const overlay = document.createElement('div');
        overlay.className = 'level-up-overlay';
        overlay.innerHTML = `
            <div class="level-up-content">
                <div class="level-up-title">🎊 升级!</div>
                <div class="level-up-change">
                    <span class="level-old">${LEVEL_CONFIG[oldLvl]?.icon} ${LEVEL_CONFIG[oldLvl]?.name}</span>
                    <span class="level-arrow">→</span>
                    <span class="level-new">${LEVEL_CONFIG[newLvl]?.icon} ${LEVEL_CONFIG[newLvl]?.name}</span>
                </div>
                <div class="level-up-perks">
                    ${LEVEL_CONFIG[newLvl]?.perk ? this.getPerkDescription(LEVEL_CONFIG[newLvl]?.perk) : ''}
                </div>
                <button class="level-up-close" onclick="this.closest('.level-up-overlay').remove()">继续学习</button>
            </div>
        `;
        document.body.appendChild(overlay);
    },

    // 获取权益描述
    getPerkDescription(perkName) {
        const perk = PERKS_CONFIG[perkName];
        if (!perk) return '';
        return `
            <div class="perk-item">
                <span class="perk-icon">${perk.icon}</span>
                <span class="perk-name">${perk.name}</span>
                <span class="perk-desc">${perk.desc}</span>
            </div>
        `;
    },

    // 检查成就
    checkAchievements() {
        const achievements = [];
        const stats = StatsManager.totalStats;
        
        // 检查所有成就
        for (const [key, config] of Object.entries(ACHIEVEMENTS_CONFIG)) {
            if (config.condition()) {
                achievements.push(key);
            }
        }
        
        return achievements;
    },

    // 解锁成就
    unlockAchievement(achievementKey) {
        if (!AppState.userStats.earnedAchievements.includes(achievementKey)) {
            AppState.userStats.earnedAchievements.push(achievementKey);
            const config = ACHIEVEMENTS_CONFIG[achievementKey];
            if (config) {
                this.addXP(config.xp);
            }
            return true;
        }
        return false;
    }
};

// 权益配置
    avatar_frame: { name: '头像框', icon: '🖼️', desc: '解锁金色头像框', unlockAt: 3 },
    achievements: { name: '成就系统', icon: '🏆', desc: '查看已获成就', unlockAt: 5 },
    priority_review: { name: '优先复习', icon: '📖', desc: '薄弱词优先复习', unlockAt: 7 }
};

// XP配置 - 更合理的经验值获取
const XP_CONFIG = {
    // 学习相关XP
    learnWord: 10,          // 学习一个新词
    reviewWord: 5,          // 复习一个单词
    perfectSession: 20,     // 完美会话（全对）
    comboBonus: 2,          // 连击奖励（每连击+2XP）
    
    // 成就相关XP
    achievementUnlock: 50,  // 解锁成就
    dailyStreak: 15,        // 连续学习奖励
    
    // 挑战相关XP
    challengeComplete: 100, // 完成挑战任务
    leaderboardPlacement: 30 // 排行榜排名奖励
};

// 游戏化管理器
const Gamification = {
    // 检查是否有某权益
    hasPerk(perkName) {
        return AppState.userStats.unlockedPerks.includes(perkName);
    },

    // 解锁新权益
    unlockNewPerks(oldLevel, newLevel) {
        const perks = AppState.userStats.unlockedPerks;
        for (let lvl = oldLevel + 1; lvl <= newLevel; lvl++) {
            const config = LEVEL_CONFIG[lvl];
            if (config?.perk && !perks.includes(config.perk)) {
                perks.push(config.perk);
            }
        }
    },

    // 计算等级
    calculateLevel(xp) {
        let level = 1;
        for (let lvl = 8; lvl >= 1; lvl--) {
            if (xp >= LEVEL_CONFIG[lvl]?.xp) {
                level = lvl;
                break;
            }
        }
        return level;
    },

    // 检查升级
    checkLevelUp() {
        const oldLevel = AppState.userStats.level;
        const newLevel = this.calculateLevel(AppState.userStats.xp);
        
        if (newLevel > oldLevel) {
            AppState.userStats.level = newLevel;
            this.unlockNewPerks(oldLevel, newLevel);
            return { leveledUp: true, oldLevel, newLevel };
        }
        return { leveledUp: false, oldLevel, newLevel };
    },

    // 计算XP奖励
    calculateXP(isNewWord) {
        return isNewWord ? XP_CONFIG.learnWord : XP_CONFIG.reviewWord;
    },

    // 添加XP
    addXP(amount) {
        AppState.userStats.xp += amount;
        AppState.userStats.totalXP += amount;
        return this.checkLevelUp();
    },

    // 显示升级通知
    showLevelUpNotification(oldLvl, newLvl) {
        const overlay = document.createElement('div');
        overlay.className = 'level-up-overlay';
        overlay.innerHTML = `
            <div class="level-up-content">
                <div class="level-up-title">🎊 升级!</div>
                <div class="level-up-change">
                    <span class="level-old">${LEVEL_CONFIG[oldLvl]?.icon} ${LEVEL_CONFIG[oldLvl]?.name}</span>
                    <span class="level-arrow">→</span>
                    <span class="level-new">${LEVEL_CONFIG[newLvl]?.icon} ${LEVEL_CONFIG[newLvl]?.name}</span>
                </div>
                <div class="level-up-perks">
                    ${LEVEL_CONFIG[newLvl]?.perk ? this.getPerkDescription(LEVEL_CONFIG[newLvl]?.perk) : ''}
                </div>
                <button class="level-up-close" onclick="this.closest('.level-up-overlay').remove()">继续学习</button>
            </div>
        `;
        document.body.appendChild(overlay);
    },

    // 获取权益描述
    getPerkDescription(perkName) {
        const perk = PERKS_CONFIG[perkName];
        if (!perk) return '';
        return `
            <div class="perk-item">
                <span class="perk-icon">${perk.icon}</span>
                <span class="perk-name">${perk.name}</span>
                <span class="perk-desc">${perk.desc}</span>
            </div>
        `;
    },

    // 检查成就
    checkAchievements() {
        // 简化的成就检查逻辑
        const achievements = [];
        const stats = StatsManager.totalStats;
        
        // 示例成就检查
        if (stats.totalLearned >= 1) achievements.push('first_word');
        if (stats.totalLearned >= 10) achievements.push('ten_words');
        if (stats.totalLearned >= 100) achievements.push('hundred_words');
        if (stats.totalLearned >= 500) achievements.push('five_hundred');
        if (stats.totalLearned >= 1000) achievements.push('thousand_words');
        
        if (AppState.userStats.streakDays >= 7) achievements.push('seven_days');
        if (AppState.userStats.streakDays >= 30) achievements.push('thirty_days');
        
        return achievements;
    }
};

// 权益配置
    themes: { name: '主题更换', icon: '🎨', desc: '解锁多种应用主题' },
    double_gold: { name: '每日双倍', icon: '💰', desc: '每日首次金币翻倍' },
    achievements: { name: '成就系统', icon: '🏆', desc: '查看已获成就' },
    sound: { name: '专属音效', icon: '🔊', desc: '答对专属音效' },
    priority_review: { name: '优先复习', icon: '📖', desc: '薄弱词优先复习' },
    title: { name: '专属称号', icon: '👑', desc: '获得传奇称号' }
};

// 金币配置
const GOLD_CONFIG = {
    dailyBonus: 10,
    baseNewWord: 5,
    baseReview: 3,
    comboMultiplier: 2,
    maxComboBonus: 10
};

// 游戏化管理器
const Gamification = {
    // 检查是否有某权益
    hasPerk(perkName) {
        return AppState.gameState.unlockedPerks.includes(perkName);
    },

    // 解锁新权益
    unlockNewPerks(oldLevel, newLevel) {
        const perks = AppState.gameState.unlockedPerks;
        for (let lvl = oldLevel + 1; lvl <= newLevel; lvl++) {
            const config = LEVEL_CONFIG[lvl];
            if (config?.perk && !perks.includes(config.perk)) {
                perks.push(config.perk);
            }
        }
    },

    // 计算等级
    calculateLevel(xp) {
        let level = 1;
        for (let lvl = 8; lvl >= 1; lvl--) {
            if (xp >= LEVEL_CONFIG[lvl]?.xp) {
                level = lvl;
                break;
            }
        }
        return level;
    },

    // 检查升级
    checkLevelUp() {
        const oldLevel = AppState.gameState.level;
        const newLevel = this.calculateLevel(AppState.gameState.xp);
        
        if (newLevel > oldLevel) {
            AppState.gameState.level = newLevel;
            this.unlockNewPerks(oldLevel, newLevel);
            return { leveledUp: true, oldLevel, newLevel };
        }
        return { leveledUp: false, oldLevel, newLevel };
    },

    // 计算金币奖励
    calculateGold(isNewWord, isWrongReview = false) {
        let baseGold = isNewWord ? GOLD_CONFIG.baseNewWord : GOLD_CONFIG.baseReview;
        if (isWrongReview) baseGold = GOLD_CONFIG.wrongReview;
        
        // 双倍金币权益
        if (this.hasPerk('double_gold')) {
            baseGold *= 2;
        }
        
        // 连击加成
        const comboBonus = Math.min(AppState.gameState.combo * GOLD_CONFIG.comboMultiplier, GOLD_CONFIG.maxComboBonus);
        return { gold: baseGold + comboBonus, bonus: comboBonus };
    },

    // 计算XP奖励
    calculateXP(isNewWord) {
        return isNewWord ? 10 : 5;
    },

    // 添加金币
    addGold(amount) {
        AppState.gameState.gold += amount;
        AppState.gameState.todayGold += amount;
    },

    // 添加XP
    addXP(amount) {
        AppState.gameState.xp += amount;
        AppState.gameState.maxCombo = Math.max(AppState.gameState.maxCombo, AppState.gameState.combo);
        
        // 检查升级
        const levelResult = this.checkLevelUp();
        return levelResult;
    },

    // 重置连击
    resetCombo() {
        AppState.gameState.combo = 0;
    },

    // 增加连击
    incrementCombo() {
        AppState.gameState.combo++;
    },

    // 显示奖励动画
    showRewardAnimation(gold, xp, levelResult) {
        // 金币/XP提示
        const rewardPopup = document.createElement('div');
        rewardPopup.className = 'reward-popup';
        rewardPopup.innerHTML = `
            <div class="reward-gold">+${gold} <i class="fas fa-coins"></i></div>
            <div class="reward-xp">+${xp} XP</div>
        `;
        document.body.appendChild(rewardPopup);
        setTimeout(() => rewardPopup.remove(), 2000);
        
        // 连击特效
        if (AppState.gameState.combo >= 5) {
            const comboDisplay = document.createElement('div');
            comboDisplay.className = 'combo-display';
            comboDisplay.innerHTML = `<div class="combo-text">${AppState.gameState.combo}</div>`;
            document.body.appendChild(comboDisplay);
            setTimeout(() => comboDisplay.remove(), 1500);
        }
        
        // 升级弹窗
        if (levelResult?.leveledUp) {
            const oldLvl = LEVEL_CONFIG[levelResult.oldLevel];
            const newLvl = LEVEL_CONFIG[levelResult.newLevel];
            
            setTimeout(() => {
                const overlay = document.createElement('div');
                overlay.className = 'level-up-overlay';
                overlay.innerHTML = `
                    <div class="level-up-content">
                        <div class="level-up-title">🎊 升级!</div>
                        <div class="level-up-stats">${oldLvl.icon} ${oldLvl.name} → ${newLvl.icon} ${newLvl.name}</div>
                        ${newLvl.perk ? `<div class="level-up-perk">${PERKS_CONFIG[newLvl.perk].icon} 解锁: ${PERKS_CONFIG[newLvl.perk].name}</div>` : ''}
                        <button class="level-up-close" onclick="this.closest('.level-up-overlay').remove()">继续学习</button>
                    </div>
                `;
                document.body.appendChild(overlay);
            }, 500);
        }
    },

    // 检查成就
    checkAchievements() {
        const g = AppState.gameState;
        const achievements = [];
        
        if (g.maxCombo >= 5) achievements.push('🔥 连击大师');
        if (g.maxCombo >= 10) achievements.push('⚡ 闪电侠');
        if (AppState.sessionStats.correct === AppState.sessionStats.total && AppState.sessionStats.total >= 5) {
            achievements.push('🎯 百发百中');
        }
        if (g.level >= 5) achievements.push('⭐ 5级达人');
        
        if (achievements.length > 0) {
            const existingAchievements = document.querySelector('.session-achievements');
            if (existingAchievements) existingAchievements.remove();
            
            const html = `
                <div class="session-achievements" style="text-align:center;margin-top:16px;">
                    <div style="font-size:16px;color:#666;margin-bottom:8px;">🏆 本次获得成就</div>
                    <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
                        ${achievements.map(a => `<span style="background:linear-gradient(135deg,#ffd700,#ff7043);color:white;padding:8px 16px;border-radius:20px;font-size:14px;font-weight:bold;">${a}</span>`).join('')}
                    </div>
                </div>
            `;
            
            const gameSummary = document.querySelector('.game-summary');
            if (gameSummary) {
                gameSummary.insertAdjacentHTML('afterend', html);
            }
        }
    }
};

// 全局函数别名
window.Gamification = Gamification;
window.LEVEL_CONFIG = LEVEL_CONFIG;
window.PERKS_CONFIG = PERKS_CONFIG;
window.GOLD_CONFIG = GOLD_CONFIG;
