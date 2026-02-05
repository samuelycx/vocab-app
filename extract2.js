const fs = require('fs');

const content = fs.readFileSync('/Users/samuelying/vocab-app/reference/MinerU_markdown_202602040153515.md', 'utf8');

const vocabMap = {};

const tableRegex = /<table>[\s\S]*?<\/table>/g;
const tables = content.match(tableRegex) || [];

tables.forEach(table => {
    const rowRegex = /<tr><td>([^<]+)<\/td><td>([^<]*)<\/td><td>([\s\S]*?)<\/td><\/tr>/g;
    let match;
    while ((match = rowRegex.exec(table)) !== null) {
        const word = match[1].trim();
        const phonetic = match[2].trim();
        const definition = match[3].trim();
        
        if (word && phonetic && word !== '单词' && !vocabMap[word]) {
            let meanings = [];
            let examples = [];
            let mnemonic = '';
            
            const meaningMatch = definition.match(/【释】([^(]+)/);
            if (meaningMatch) {
                let meaning = meaningMatch[1].trim();
                meaning = meaning.replace(/\([v|n|adj|adv|prep|conj|pron|det]\)/g, '').trim();
                meanings.push(meaning);
            }
            
            const exampleMatches = definition.matchAll(/【例】([^\[]+)/g);
            for (const m of exampleMatches) {
                let ex = m[1].trim().replace(/【拓展】.*$/, '').trim();
                if (ex) examples.push(ex);
            }
            
            const tuozhanMatches = definition.matchAll(/【拓展】([^\【]+)/g);
            for (const m of tuozhanMatches) {
                mnemonic += m[1].trim().replace(/;/g, '；') + '; ';
            }
            
            vocabMap[word] = {
                phonetic,
                meanings: [...new Set(meanings)],
                examples: [...new Set(examples)].slice(0, 2),
                mnemonic: mnemonic.slice(0, 100),
                category: 'academic'
            };
        }
    }
});

console.log(`第二本提取到: ${Object.keys(vocabMap).length} 个词汇`);
fs.writeFileSync('/Users/samuelying/vocab-app/vocab2.json', JSON.stringify(vocabMap, null, 2));
