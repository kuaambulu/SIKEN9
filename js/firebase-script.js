// SIKEN9 - halaman publik: membaca koleksi public_announcements
import { db } from './firebase-config.js';
import { collection, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

let allData = [], filteredData = [], currentPage = 1;
const $ = id => document.getElementById(id);
const aman = s => String(s || '-').replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BULAN = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];

// selisih hari dari hari ini; null jika tanggal tidak terbaca
function sisaHari(tanggal) {
    const [d, b, y] = String(tanggal || '').toLowerCase().trim().split(/\s+/);
    const m = BULAN.indexOf((b || '').slice(0, 3));
    if (m < 0 || !y) return null;
    const hariIni = new Date();
    hariIni.setHours(0, 0, 0, 0);
    return Math.round((new Date(+y, m, +d) - hariIni) / 86400000);
}

function badge(tanggal) {
    const n = sisaHari(tanggal);
    if (n === null) return '';
    const [teks, warna] = n === 0 ? ['HARI INI', '#d32f2f'] : n === 1 ? ['Besok', '#ff5722']
        : n <= 7 ? [`${n} Hari Lagi`, '#ff9800'] : n <= 30 ? [`${n} Hari Lagi`, '#4caf50']
        : [`${n} Hari Lagi`, '#2196f3'];
    return `<div class="countdown-badge" style="background:${warna}">${teks}</div>`;
}

// gambar kartun pengganti jika foto belum diunggah
const kartun = wanita => 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="#1e73d8"/>' +
    (wanita ? '<path d="M60 250Q55 70 150 70T240 250L270 400H30Z" fill="#fff"/>' : '') +
    '<path d="M50 400Q55 270 150 270T250 400Z" fill="' + (wanita ? '#f4f4f4' : '#263238') + '"/>' +
    '<circle cx="150" cy="180" r="68" fill="#f2c49b"/>' +
    (wanita ? '' : '<path d="M85 150Q90 80 150 80T215 150Z" fill="#111"/>') +
    '<circle cx="126" cy="180" r="7" fill="#333"/><circle cx="174" cy="180" r="7" fill="#333"/>' +
    '<path d="M122 210Q150 236 178 210" stroke="#a0522d" stroke-width="6" fill="none"/></svg>');

const foto = (src, wanita, alt) => `<img src="${aman(src || kartun(wanita))}" alt="${alt}"
    style="width:48%;aspect-ratio:3/4;object-fit:cover;border-radius:10px">`;

const baris = (label, isi) => `<div class="data-row"><div class="data-label">${label}</div>
    <div class="data-value">${aman(isi)}</div></div>`;

const bagian = (kelas, judul, x, akhiran) => `
    <div class="section ${kelas}">
        <div class="section-title">${judul}</div>
        ${baris('Nama', x['nama' + akhiran])}
        ${baris('Agama', x['agama' + akhiran])}
        ${baris('Pekerjaan', x['pekerjaan' + akhiran])}
    </div>`;

function renderPage() {
    const konten = $('content'), halaman = $('pagination');
    $('totalData').textContent = allData.length;
    $('displayedData').textContent = filteredData.length;

    if (!filteredData.length) {
        konten.innerHTML = '<div class="no-data"><h3>Tidak Ada Pengumuman</h3><p>Belum ada pengumuman aktif yang sesuai.</p></div>';
        halaman.style.display = 'none';
        return;
    }
    const per = window.innerWidth <= 768 ? 1 : window.innerWidth <= 900 ? 2 : 3;
    const total = Math.ceil(filteredData.length / per);
    currentPage = Math.min(Math.max(currentPage, 1), total);

    konten.innerHTML = '<div class="announcements-grid">' +
        filteredData.slice((currentPage - 1) * per, currentPage * per).map(x => `
        <div class="announcement-card">
            <div class="card-header">
                <div class="card-number"><span>${aman(x.nomorPemeriksaan)}</span></div>
                ${badge(x.tanggalNikah)}
            </div>
            <div style="display:flex;justify-content:space-between;padding:12px">
                ${foto(x.fotoSuami, false, 'Foto calon suami')}
                ${foto(x.fotoIstri, true, 'Foto calon istri')}
            </div>
            ${bagian('gender-male', 'Calon Suami', x, 'LakiLaki')}
            ${bagian('gender-female', 'Calon Istri', x, 'Perempuan')}
            ${bagian('gender-wali', 'Wali Nikah', x, 'Wali')}
            <div class="section">
                <div class="schedule-highlight">
                    <div class="date">${aman(x.tanggalNikah)}</div>
                    <div class="location">📍 ${aman(x.tempatNikah)}</div>
                </div>
            </div>
        </div>`).join('') + '</div>';

    halaman.style.display = total > 1 ? 'flex' : 'none';
    $('currentPage').textContent = currentPage;
    $('totalPages').textContent = total;
    $('prevBtn').disabled = currentPage === 1;
    $('nextBtn').disabled = currentPage === total;
}

function cari() {
    const q = $('searchInput').value.toLowerCase().trim();
    filteredData = allData.filter(x => [x.namaLakiLaki, x.namaPerempuan, x.tanggalNikah]
        .some(v => String(v || '').toLowerCase().includes(q)));
    currentPage = 1;
    renderPage();
}

window.changePage = arah => {
    currentPage += arah;
    renderPage();
    $('statsBar').scrollIntoView({ behavior: 'smooth' });
};

$('searchInput').addEventListener('input', cari);
window.addEventListener('resize', renderPage);

onSnapshot(collection(db, 'public_announcements'), snap => {
    allData = snap.docs.map(d => d.data())
        .filter(x => !(sisaHari(x.tanggalNikah) < 0))
        .sort((a, b) => (sisaHari(a.tanggalNikah) ?? 1e9) - (sisaHari(b.tanggalNikah) ?? 1e9));
    cari();
}, err => {
    console.error(err);
    $('content').innerHTML = '<div class="no-data"><h3>Data tidak dapat dimuat</h3><p>Silakan muat ulang halaman.</p></div>';
});
