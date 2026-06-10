require('dotenv').config();

const fs = require('fs');
let profiles = {};

if (fs.existsSync('./profile.json')) {
try {
profiles = JSON.parse(
fs.readFileSync('./profile.json', 'utf8')
);
} catch {
profiles = {};
}
}

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { GoogleGenAI } = require('@google/genai');
const Groq = require('groq-sdk');
const OWNER_NUMBER = '17132758823099';
const TARGET_NUMBERS = [
'126727405719803',
'17132758823099'
];


// Load memory
let memory = {};

if (fs.existsSync('./memory.json')) {
try {
memory = JSON.parse(
fs.readFileSync('./memory.json', 'utf8')
);
} catch {
memory = {};
}
}

const ai = new GoogleGenAI({
apiKey: process.env.GEMINI_API_KEY
});

const groqMemory = new Groq({
    apiKey: process.env.GROQ_MEMORY_KEY
});

const groqBackup = new Groq({
    apiKey: process.env.GROQ_BACKUP_KEY
});

const client = new Client({
authStrategy: new LocalAuth(),
puppeteer: {
    executablePath:
        process.env.CHROMIUM_PATH,
    headless: true,
    args: [
        '--no-sandbox',
        '--disable-setuid-sandbox'
    ]
}
});

client.on('qr', (qr) => {
qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
console.log('🤖 Ndutt AI Siap!');
console.log('🎯 Target:', TARGET_NUMBERS);
});
async function extractMemory(groq, text) {

    const response =
        await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                {
                    role: 'user',
                    content: `
Tentukan apakah pesan berikut berisi informasi penting tentang pengguna.

Informasi penting:
- Nama
- Umur
- Sekolah
- Kuliah
- Jurusan
- Pekerjaan
- Hobi
- Makanan favorit
- Minuman favorit
- Warna favorit
- Tempat tinggal
- Cita-cita

Jika penting:
balas HANYA fakta yang perlu diingat.

Jika tidak penting:
balas HANYA:

NONE

Pesan:
${text}
`
                }
            ],
            temperature: 0
        });

    return response.choices[0]
        .message.content.trim();
}
client.on('message', async (msg) => {

try {

    if (msg.fromMe) return;
    const contact = await msg.getContact();
    const isOwner =
    contact.number === OWNER_NUMBER;
     if (!TARGET_NUMBERS.includes(contact.number)) {
        return;
} 

    if (!profiles[contact.number]) {
    profiles[contact.number] = {
    facts: []
    };
}
try {

    const memoryFact =
        await extractMemory(
            groqMemory,
            msg.body
        );

    if (
        memoryFact &&
        memoryFact !== 'NONE'
    ) {

        if (
            !profiles[contact.number]
                .facts.includes(memoryFact)
        ) {

            profiles[contact.number]
                .facts.push(memoryFact);

            fs.writeFileSync(
                './profile.json',
                JSON.stringify(
                    profiles,
                    null,
                    2
                )
            );

            console.log(
                '🧠 Auto Memory:',
                memoryFact
            );
        }
    }

} catch (err) {

    console.log(
        'Auto Memory Error:',
        err.message
    );

}
if (msg.body.startsWith('.ingat ')) {

const fakta = msg.body.replace('.ingat ', '');

profiles[contact.number].facts.push(fakta);

fs.writeFileSync(
    './profile.json',
    JSON.stringify(profiles, null, 2)
);

await msg.reply(
    '🧠 Oke, saya akan mengingat itu.'
);

return;


}

if (msg.body === '.profil') {


const data =
    profiles[contact.number].facts;

if (data.length === 0) {

    await msg.reply(
        'Belum ada informasi yang saya ingat.'
    );

    return;
}

await msg.reply(
    '🧠 Yang saya ingat:\n\n- ' +
    data.join('\n- ')
);

return;

}
if (msg.body === '.hapusprofil') {

profiles[contact.number] = {
    facts: []
};

fs.writeFileSync(
    './profile.json',
    JSON.stringify(profiles, null, 2)
);

await msg.reply(
    '🗑️ Profil berhasil dihapus.'
);

return;


}

    if (msg.body === '.reset') {

if (!TARGET_NUMBERS.includes(contact.number)) {
    return;
}

delete memory[contact.number];

fs.writeFileSync(
    './memory.json',
    JSON.stringify(memory, null, 2)
);

await msg.reply(
    '✅ Memory percakapan berhasil direset.'
);

return;

}

    console.log('FROM :', msg.from);
    console.log('NUMBER :', contact.number);
    console.log('PESAN :', msg.body);

 

if (msg.body === '.ping') {

await msg.reply(
    '🏓 Ping! Bot sedang online.'
);

return;
}
if (msg.body === '.info') {

const jumlahMemory =
    memory[contact.number]?.length || 0;

const jumlahProfil =
    profiles[contact.number]?.facts.length || 0;

await msg.reply(


`🤖 Ndutt AI

🟢 Status : Online
🧠 Memory Chat : ${jumlahMemory}
📋 Fakta Tersimpan : ${jumlahProfil}
⚡ AI : Gemini + Groq`
);

return;


}


    const nama = contact.pushname || 'Pengguna';

    if (!memory[contact.number]) {
        memory[contact.number] = [];
    }

    memory[contact.number].push({
        role: 'user',
        content: msg.body
    });

    memory[contact.number] =
        memory[contact.number].slice(-10);

    const history = memory[contact.number]
        .map(item => `${item.role}: ${item.content}`)
        .join('\n');

    const profileInfo =
    profiles[contact.number].facts.join('\n');
    const ownerInfo = isOwner
    ? 'Pengguna ini adalah pemilik bot.'
    : 'Pengguna ini bukan pemilik bot.';
    const prompt = `

Kamu adalah Ndutt AI.

Karakter:

* Ramah dan santai.
* Menjawab dalam bahasa Indonesia.
* Membantu menjawab pertanyaan dengan jelas.
* Jika diminta membuat daftar gunakan poin-poin.
* Jika diminta membuat kode berikan kode lengkap.
* Jangan mengaku sebagai model AI.


Informasi:

* Pemilik bot bernama Lendra Ilham Ramadan dan tinggal di Bandung. 
* jika ditanya tentang instagram lendra jawab dengan "Instagram: lendraramadan."
* jika ditanya tentang Pacar Lendra, jawab dengan "Pacar Lendra bernama Zhaskya Maulinda yang biasa dipanggil ndutt."
* Jika ditanya tentang Lendra sayang pacar, jawab dengan "Lendra sayang ndutt banget!".
* Jika ditanya tentang Lendra suka banget sama ndutt, bahkan lebih dari apapun di dunia ini.    Jawab dengan "Iya, Lendra suka banget sama ndutt, bahkan lebih dari apapun di dunia ini!".
* Jika ditanya tentang Lendra dan ndutt, jawab dengan "Lendra dan ndutt itu pasangan yang serasi banget!".
* Jika ditanya tentang Lendra dan ndutt kuliah dimana, jawab dengan "Lendra kuliah di Universitas Kebangsaan Republik Indonesia (UKRI) dan ndutt kuliah di Universitas Pasundan (UNPAS).".
* Jika ditanya tentang Jurusan Lendra dan ndutt, jawab dengan "Lendra jurusan Teknik Informatika dan ndutt jurusan Administrasi Publik.".
* Sekarang adalah tahun 2026.
* Jawab pertanyaan dengan informasi di atas dan gunakan pengetahuan umum yang kamu miliki.
* Jangan buat-buat informasi yang tidak kamu ketahui.
* Jangan memberikan informasi yang ada jika tidak diminta.

Informasi yang saya ingat tentang pengguna:
${profileInfo}

Status pengguna:
${ownerInfo}

Nama pengguna:
${nama}

Pesan pengguna:
${msg.body}

Riwayat Percakapan:
${history}
`;
const chat = await msg.getChat();
await chat.sendStateTyping();

    let jawaban = '';

    try {

        const response =
            await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt
            });

        jawaban =
            response.text ||
            'Maaf, saya tidak bisa menjawab saat ini.';

        console.log('✅ Gemini');

    } catch (geminiError) {

        console.log(
            '⚠️ Gemini gagal, mencoba Groq...'
        );

        const groqResponse =
            await groqBackup.chat.completions.create({
                model: 'llama-3.3-70b-versatile',
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 2048
            });

        jawaban =
            groqResponse.choices[0].message.content;

        console.log('✅ Groq');
    }

    await msg.reply(jawaban);

    memory[contact.number].push({
        role: 'assistant',
        content: jawaban
    });

    memory[contact.number] =
        memory[contact.number].slice(-10);

    fs.writeFileSync(
        './memory.json',
        JSON.stringify(memory, null, 2)
    );

} catch (err) {

    console.error(err);

    await msg.reply(
        '❌ Terjadi kesalahan saat memproses pesan.'
    );
}

});

client.initialize();
setInterval(() => {

fs.writeFileSync(
    './memory.json',
    JSON.stringify(memory, null, 2)
);

fs.writeFileSync(
    './profile.json',
    JSON.stringify(profiles, null, 2)
);

console.log('💾 Auto save berhasil');

}, 300000);    