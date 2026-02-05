const fs = require('fs');

// 读取两本书
const vocab1 = JSON.parse(fs.readFileSync('/Users/samuelying/vocab-app/vocabulary-full.json', 'utf8'));
const vocab2 = JSON.parse(fs.readFileSync('/Users/samuelying/vocab-app/vocab2.json', 'utf8'));

console.log('第一本: ' + Object.keys(vocab1).length + ' 词');
console.log('第二本: ' + Object.keys(vocab2).length + ' 词');

// 合并（第一本优先，重复的不覆盖）
const merged = { ...vocab2, ...vocab1 };

console.log('合并后: ' + Object.keys(merged).length + ' 词');

// 生成新的app.js
const vocabContent = '// 词汇管理器\nconst VocabManager = {\n    // 小托福核心词库 (共 ' + Object.keys(merged).length + ' 词)\n    vocabulary: ' + JSON.stringify(merged, null, 4) + ',\n    wrongWords: [],\n    learningProgress: {},\n\n    loadVocabulary() {},\n\n    getWord(word) {\n        return this.vocabulary[word] || { meanings: [\'未知\'], phonetic: \'\', examples: [] };\n    },\n\n    getStudyCounts(dailyGoal) {\n        const learned = Object.keys(this.learningProgress).filter(k => this.learningProgress[k].learned);\n        const todayLearned = StatsManager.todayStats.learned;\n        const newCount = Object.keys(this.vocabulary).length - learned.length;\n        const reviewCount = MemoryManager.getDueWords().length;\n        return {\n            new: Math.max(0, Math.min(newCount, dailyGoal - todayLearned)),\n            review: reviewCount,\n            mixed: Math.min(dailyGoal - todayLearned, Math.max(newCount, reviewCount))\n        };\n    },\n\n    getStudyQueue(mode, count) {\n        const learned = Object.keys(this.learningProgress).filter(k => this.learningProgress[k].learned);\n        const unlearned = Object.keys(this.vocabulary).filter(w => !this.learningProgress[w]?.learned);\n        const review = MemoryManager.getDueWords();\n        let queue = [];\n        switch(mode) {\n            case \'new\': queue = unlearned.slice(0, count); break;\n            case \'review\': queue = review.slice(0, count); break;\n            case \'mixed\':\n                const half = Math.floor(count / 2);\n                queue = [...unlearned.slice(0, half), ...review.slice(0, half)];\n                break;\n        }\n        return queue;\n    },\n\n    getCategoryWords(category) {\n        return Object.entries(this.vocabulary)\n            .filter(([_, data]) => data.category === category)\n            .map(([word]) => word);\n    },\n\n    addWrongWord(word) {\n        const existing = this.wrongWords.find(w => w.word === word);\n        if (existing) {\n            existing.count++;\n            existing.wrongDate = new Date().toISOString();\n        } else {\n            this.wrongWords.push({ word, count: 1, wrongDate: new Date().toISOString() });\n        }\n    },\n\n    importFromJSON(data) {\n        Object.assign(this.vocabulary, data);\n    }\n};';

// 读取原app.js并替换
const appContent = fs.readFileSync('/Users/samuelying/vocab-app/js/app.js', 'utf8');
const vocabStart = appContent.indexOf('// 小托福核心词库');
const vocabEnd = appContent.indexOf('\n\n// 记忆曲线管理器');

if (vocabStart !== -1 && vocabEnd !== -1) {
    const newApp = appContent.substring(0, vocabStart) + vocabContent + appContent.substring(vocabEnd);
    fs.writeFileSync('/Users/samuelying/vocab-app/js/app.js', newApp);
    console.log('已更新app.js！');
} else {
    console.log('找不到位置');
}
