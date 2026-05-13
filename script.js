document.addEventListener('DOMContentLoaded', () => {
    const sbdInput = document.getElementById('sbdInput');
    const searchBtn = document.getElementById('searchBtn');
    const resultContainer = document.getElementById('resultContainer');
    let studentData = [];

    const SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vR-fFxbR4IHG80FHSqNT1ZMVRM5RWON4jTR_Ra1XbgXVkxw54tZPGlQ5FRUhIamZCPvHGgArEbPep_c/pub?output=csv';

    function isValidScore(score) {
        if (score === undefined || score === null || score === '' || score === 'N/V') return false;
        const normalized = String(score).replace(',', '.');
        return !isNaN(parseFloat(normalized));
    }

    function parseScore(score) {
        if (!score || score === '') return 'N/V';
        if (typeof score === 'string') {
            if (score.toUpperCase().includes('VẮNG') || score.toUpperCase().includes('N/V')) return 'N/V';
            const normalized = score.replace(',', '.');
            const num = parseFloat(normalized);
            return isNaN(num) ? 'N/V' : num;
        }
        return parseFloat(score);
    }

    function parseCSV(text) {
        const lines = text.split('\n').filter(line => line.trim());
        if (lines.length < 2) return [];

        const headers = lines[0].replace(/^\uFEFF/, '').split(',').map(h => h.trim().toUpperCase());
        const students = [];

        for (let i = 1; i < lines.length; i++) {
            const values = [];
            let current = '', inQuotes = false, line = lines[i];

            for (let j = 0; j < line.length; j++) {
                if (line[j] === '"') inQuotes = !inQuotes;
                else if (line[j] === ',' && !inQuotes) { values.push(current.trim()); current = ''; }
                else current += line[j];
            }
            values.push(current.trim());

            if (values.length >= headers.length) {
                const rawStudent = {};
                headers.forEach((h, idx) => { rawStudent[h] = values[idx]; });

                const student = {
                    'SBD': rawStudent['SBD'],
                    'HỌ VÀ TÊN': rawStudent['HỌ VÀ TÊN'],
                    'ĐIỂM THI': rawStudent['ĐIỂM THI'],
                    'GHI CHÚ': rawStudent['GHI CHÚ'],
                    'Toán': parseScore(rawStudent['TOÁN']),
                    'Văn': parseScore(rawStudent['NGỮ VĂN']),
                    'Anh': parseScore(rawStudent['TIẾNG ANH']),
                    'Lý': parseScore(rawStudent['LÝ']),
                    'Hóa': parseScore(rawStudent['HOÁ']),
                    'Sinh': parseScore(rawStudent['SINH'])
                };
                students.push(student);
            }
        }
        return students;
    }

    async function loadStudentData() {
        try {
            const response = await fetch(SHEET_URL);
            const text = await response.text();
            studentData = parseCSV(text);
        } catch (e) {
            resultContainer.innerHTML = '<p style="color:red;">Lỗi tải dữ liệu.</p>';
        }
    }

    function displayStudent(data) {
        // 1. Thông tin học sinh & Ghi chú
        let html = `<div class="student-info"><h2>Thông tin học sinh</h2><table class="info-table"><tbody>`;
        ['SBD', 'HỌ VÀ TÊN', 'ĐIỂM THI'].forEach(f => {
            if (data[f]) html += `<tr><th>${f}:</th><td>${data[f]}</td></tr>`;
        });
        
        if (data['GHI CHÚ'] && data['GHI CHÚ'].trim() !== '') {
            html += `<tr style="color: #d9534f; font-weight: bold;"><th>GHI CHÚ:</th><td>${data['GHI CHÚ']}</td></tr>`;
        }
        html += `</tbody></table></div>`;

        // 2. Điểm thi (Chỉ hiện môn có điểm)
        const subjects = ['Toán', 'Văn', 'Anh', 'Lý', 'Hóa', 'Sinh'];
        const validSubjects = subjects.filter(s => isValidScore(data[s]));

        if (validSubjects.length > 0) {
            html += `<div class="score-info"><h2>Kết quả điểm</h2><table class="score-table"><thead><tr>`;
            validSubjects.forEach(s => html += `<th>${s}</th>`);
            html += `</tr></thead><tbody><tr>`;
            validSubjects.forEach(s => html += `<td>${data[s]}</td>`);
            html += `</tr></tbody></table></div>`;
        }

        // 3. Danh sách đầy đủ các khối thi
        const khoiMap = {
            'A00': { subs: ['Toán', 'Lý', 'Hóa'], color: '#ffebee', text: '#c62828' }, // Đỏ nhạt
            'A01': { subs: ['Toán', 'Lý', 'Anh'], color: '#fff8e1', text: '#856404' }, // Vàng nhạt
            'B00': { subs: ['Toán', 'Hóa', 'Sinh'], color: '#e8f5e9', text: '#2e7d32' }, // Xanh lá nhạt
            'D01': { subs: ['Văn', 'Toán', 'Anh'], color: '#e3f2fd', text: '#1565c0' }, // Xanh dương nhạt
            'D07': { subs: ['Toán', 'Hóa', 'Anh'], color: '#f3e5f5', text: '#7b1fa2' }, // Tím nhạt
            'A02': { subs: ['Toán', 'Lý', 'Sinh'], color: '#fce4ec', text: '#ad1457' },
            'B08': { subs: ['Toán', 'Sinh', 'Anh'], color: '#e0f2f1', text: '#00695c' },
            'C01': { subs: ['Văn', 'Toán', 'Lý'], color: '#efebe9', text: '#4e342e' }
        };

        html += `<div class="group-code"><h2>Mã khối phù hợp</h2><div style="display: flex; flex-wrap: wrap; gap: 10px;">`;

        let found = false;
        for (const [code, config] of Object.entries(khoiMap)) {
            if (config.subs.every(s => isValidScore(data[s]))) {
                const sum = config.subs.reduce((a, b) => a + parseScore(data[b]), 0);
                html += `
                <div style="background: ${config.color}; color: ${config.text}; padding: 10px 15px; border-radius: 12px; border: 1px solid rgba(0,0,0,0.05); min-width: 120px; text-align: center;">
                    <strong style="font-size: 1.2em;">${code}</strong><br>
                    <span style="font-size: 1.1em; font-weight: bold;">${sum.toFixed(2)}</span>
                </div>`;
                found = true;
            }
        }

        if (!found) html += `<p style="color: #666;">Không đủ dữ liệu môn học để xét khối.</p>`;
        html += `</div></div>`;
        
        resultContainer.innerHTML = html;
    }

    searchBtn.addEventListener('click', async () => {
        const sbd = sbdInput.value.trim();
        if (!sbd) return;
        if (studentData.length === 0) await loadStudentData();
        const student = studentData.find(std => String(std['SBD']).includes(sbd));
        if (!student) resultContainer.innerHTML = `<p style="color:orange;">Không tìm thấy SBD: ${sbd}</p>`;
        else displayStudent(student);
    });

    loadStudentData();
});