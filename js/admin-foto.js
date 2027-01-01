// SIKEN9 - data publik dan foto mempelai (simpan di js/admin-foto.js)
import { db } from './firebase-config.js';
import { collection, doc, setDoc, getDocs, deleteDoc, updateDoc, deleteField }
    from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

const KOLOM = ['nomorPemeriksaan', 'namaLakiLaki', 'agamaLakiLaki', 'pekerjaanLakiLaki',
    'namaPerempuan', 'agamaPerempuan', 'pekerjaanPerempuan',
    'namaWali', 'agamaWali', 'pekerjaanWali', 'tanggalNikah', 'tempatNikah'];
const publik = id => doc(db, 'public_announcements', id);

// merge: foto yang sudah diunggah tidak ikut tertimpa
window.simpanPublik = (id, d) => setDoc(publik(id),
    Object.fromEntries(KOLOM.map(k => [k, d[k] || '-'])), { merge: true });
window.hapusPublik = id => deleteDoc(publik(id));

window.sinkronPublik = async () => {
    const snap = await getDocs(collection(db, 'announcements'));
    for (const d of snap.docs) await window.simpanPublik(d.id, d.data());
    console.log('Disalin:', snap.size);
};

// kolom: 'fotoSuami' atau 'fotoIstri'
window.unggahFoto = (id, kolom) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
        const nama = document.querySelector(`button[onclick="unggahFoto('${id}','${kolom}')"]`)
            ?.closest('tr').cells[kolom === 'fotoSuami' ? 1 : 2].textContent || '';
        if (!confirm(`Simpan "${input.files[0].name}" sebagai ${kolom === 'fotoSuami' ? 'foto suami' : 'foto istri'} ${nama}?`)) return;
        try {
            const img = await createImageBitmap(input.files[0]);
            const c = document.createElement('canvas');
            c.width = 300; c.height = 400; // potong tengah 3:4 dan perkecil
            const s = Math.max(300 / img.width, 400 / img.height);
            const w = img.width * s, h = img.height * s;
            c.getContext('2d').drawImage(img, (300 - w) / 2, (400 - h) / 2, w, h);
            await updateDoc(publik(id), { [kolom]: c.toDataURL('image/jpeg', 0.7) });
            alert('Foto tersimpan.');
        } catch (e) {
            alert('Gagal mengunggah foto: ' + e.message);
        }
    };
    input.click();
};

window.hapusFoto = async id => {
    if (!confirm('Hapus kedua foto?')) return;
    try {
        await updateDoc(publik(id), { fotoSuami: deleteField(), fotoIstri: deleteField() });
    } catch (e) {
        alert('Gagal: ' + e.message);
    }
};
