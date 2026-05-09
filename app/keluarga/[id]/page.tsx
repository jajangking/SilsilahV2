'use client';

import { useEffect, useState, use } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, doc, getDoc, addDoc, orderBy, updateDoc, deleteDoc } from 'firebase/firestore';
import { ChevronLeftIcon, PlusIcon, UserIcon, XMarkIcon, HeartIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

interface AnggotaKeluarga {
  id: string;
  nama: string;
  jenisKelamin: 'L' | 'P';
  tglLahir?: string;
  fotoUrl?: string;
  parentId: string | null;
  level: number;
  pasanganNama?: string;
  pasanganTglLahir?: string;
  pasanganFotoUrl?: string;
  pasanganJenisKelamin?: 'L' | 'P';
}

interface KepalaKeluarga {
  id: string;
  nama: string;
  jenisKelamin: 'L' | 'P';
  tglLahir?: string;
  fotoUrl?: string;
  pasanganNama?: string;
  pasanganTglLahir?: string;
  pasanganFotoUrl?: string;
  pasanganJenisKelamin?: 'L' | 'P';
}

const hitungUmur = (tglLahir?: string) => {
  if (!tglLahir) return null;
  const lahir = new Date(tglLahir);
  const sekarang = new Date();
  let umur = sekarang.getFullYear() - lahir.getFullYear();
  const m = sekarang.getMonth() - lahir.getMonth();
  if (m < 0 || (m === 0 && sekarang.getDate() < lahir.getDate())) {
    umur--;
  }
  return umur;
};

const getGDDirectLink = (url?: string) => {
  if (!url) return null;
  if (url.includes('drive.google.com')) {
    const id = url.split('/d/')[1]?.split('/')[0] || url.split('id=')[1]?.split('&')[0];
    return id ? `https://lh3.googleusercontent.com/d/${id}` : url;
  }
  return url;
};

export default function DetailKeluarga({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [kk, setKK] = useState<KepalaKeluarga | null>(null);
  const [anggota, setAnggota] = useState<AnggotaKeluarga[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCleanView, setIsCleanView] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSpouseModalOpen, setIsSpouseModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  const [selectedParent, setSelectedParent] = useState<{ id: string, nama: string } | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<{ 
    id: string, 
    nama: string, 
    tglLahir?: string, 
    fotoUrl?: string, 
    jenisKelamin: 'L' | 'P', 
    isKK: boolean, 
    isSpouse: boolean 
  } | null>(null);
  
  const [namaBaru, setNamaBaru] = useState('');
  const [jenisKelaminBaru, setJenisKelaminBaru] = useState<'L' | 'P'>('L');
  const [tglLahirBaru, setTglLahirBaru] = useState('');
  const [fotoBaru, setFotoBaru] = useState('');

  const [namaSpouse, setNamaSpouse] = useState('');
  const [jkSpouse, setJkSpouse] = useState<'L' | 'P'>('P');
  const [tglLahirSpouse, setTglLahirSpouse] = useState('');
  const [fotoSpouse, setFotoSpouse] = useState('');

  const [editNama, setEditNama] = useState('');
  const [editJk, setEditJk] = useState<'L' | 'P'>('L');
  const [editTglLahir, setEditTglLahir] = useState('');
  const [editFoto, setEditFoto] = useState('');
  
  const [isAdding, setIsAdding] = useState(false);
  const [activePhoto, setActivePhoto] = useState<{ url: string, nama: string } | null>(null);

  const fetchData = async () => {
    try {
      const kkDoc = await getDoc(doc(db, 'kepala_keluarga', id));
      if (kkDoc.exists()) {
        setKK({ id: kkDoc.id, ...kkDoc.data() } as KepalaKeluarga);
      }
      const q = query(collection(db, 'anggota_keluarga'), where('kkId', '==', id), orderBy('createdAt', 'asc'));
      const querySnapshot = await getDocs(q);
      setAnggota(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AnggotaKeluarga[]);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleAddAnak = (parent: { id: string, nama: string }) => {
    setSelectedParent(parent);
    setNamaBaru(''); setTglLahirBaru(''); setFotoBaru(''); setJenisKelaminBaru('L');
    setIsModalOpen(true);
  };

  const handleAddPasangan = (person: { id: string, nama: string, isKK: boolean, currentGender: 'L' | 'P' }) => {
    setSelectedPerson({ id: person.id, nama: person.nama, jenisKelamin: person.currentGender, isKK: person.isKK, isSpouse: true });
    setNamaSpouse(''); setTglLahirSpouse(''); setFotoSpouse(''); 
    setJkSpouse(person.currentGender === 'L' ? 'P' : 'L');
    setIsSpouseModalOpen(true);
  };

  const handleEdit = (person: { id: string, nama: string, tglLahir?: string, fotoUrl?: string, jenisKelamin: 'L' | 'P', isKK: boolean, isSpouse: boolean }) => {
    setSelectedPerson(person);
    setEditNama(person.nama);
    setEditJk(person.jenisKelamin || (person.isSpouse ? 'P' : 'L'));
    setEditTglLahir(person.tglLahir || '');
    setEditFoto(person.fotoUrl || '');
    setIsEditModalOpen(true);
  };

  const handleDelete = async (person: { id: string, isKK: boolean, isSpouse: boolean }) => {
    if (!confirm('Hapus data ini?')) return;
    try {
      if (person.isSpouse) {
        const collectionName = person.isKK ? 'kepala_keluarga' : 'anggota_keluarga';
        await updateDoc(doc(db, collectionName, person.id), { 
          pasanganNama: null,
          pasanganTglLahir: null,
          pasanganFotoUrl: null,
          pasanganJenisKelamin: null
        });
      } else {
        if (person.isKK) { alert("Kepala keluarga tidak bisa dihapus dari sini."); return; }
        await deleteDoc(doc(db, 'anggota_keluarga', person.id));
      }
      await fetchData();
    } catch (error) { console.error("Error deleting:", error); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaBaru.trim() || !kk || !selectedParent) return;
    setIsAdding(true);
    try {
      const parentData = selectedParent.id === kk.id ? { level: 0 } : anggota.find(a => a.id === selectedParent.id);
      const newLevel = (parentData?.level ?? 0) + 1;
      await addDoc(collection(db, 'anggota_keluarga'), {
        nama: namaBaru, jenisKelamin: jenisKelaminBaru, tglLahir: tglLahirBaru || null, fotoUrl: fotoBaru || null,
        parentId: selectedParent.id, kkId: id, level: newLevel, createdAt: new Date()
      });
      setIsModalOpen(false);
      await fetchData();
    } catch (error) { console.error("Error adding child:", error); } finally { setIsAdding(false); }
  };

  const handleSpouseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaSpouse.trim() || !selectedPerson) return;
    setIsAdding(true);
    try {
      const collectionName = selectedPerson.isKK ? 'kepala_keluarga' : 'anggota_keluarga';
      await updateDoc(doc(db, collectionName, selectedPerson.id), { 
        pasanganNama: namaSpouse,
        pasanganJenisKelamin: jkSpouse,
        pasanganTglLahir: tglLahirSpouse || null,
        pasanganFotoUrl: fotoSpouse || null
      });
      setIsSpouseModalOpen(false);
      await fetchData();
    } catch (error) { console.error("Error adding spouse:", error); } finally { setIsAdding(false); }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editNama.trim() || !selectedPerson) return;
    setIsAdding(true);
    try {
      const collectionName = selectedPerson.isKK ? 'kepala_keluarga' : 'anggota_keluarga';
      const data: any = selectedPerson.isSpouse 
        ? { pasanganNama: editNama, pasanganJenisKelamin: editJk, pasanganTglLahir: editTglLahir || null, pasanganFotoUrl: editFoto || null } 
        : { nama: editNama, jenisKelamin: editJk, tglLahir: editTglLahir || null, fotoUrl: editFoto || null };
      await updateDoc(doc(db, collectionName, selectedPerson.id), data);
      setIsEditModalOpen(false);
      await fetchData();
    } catch (error) { console.error("Error updating:", error); } finally { setIsAdding(false); }
  };

  const renderTree = (parentId: string | null) => {
    const children = anggota.filter(a => a.parentId === parentId);
    if (children.length === 0) return null;
    return (
      <ul className="flex justify-center pt-10 relative list-none">
        {children.map((child) => (
          <li key={child.id} className="relative px-4 text-center after:content-[''] after:absolute after:top-0 after:right-1/2 after:border-t-2 after:border-zinc-700 after:w-1/2 after:h-10 before:content-[''] before:absolute before:top-0 before:left-1/2 before:border-t-2 before:border-zinc-700 before:w-1/2 before:h-10 first:after:border-0 last:before:border-0 only:after:border-0 only:before:border-0">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[2px] h-10 bg-zinc-700"></div>
            
            <div className="inline-block relative pt-10">
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-0">
                  {/* Main Person Node */}
                  <div className={`${child.jenisKelamin === 'L' ? 'bg-blue-600/10 border-blue-500/30' : 'bg-pink-600/10 border-pink-500/30'} rounded-2xl border shadow-sm flex flex-col items-center p-4 w-[150px] ${isCleanView ? 'h-[160px]' : 'h-[210px]'} transition-all z-10 relative group`}>
                    <button 
                      onClick={() => child.fotoUrl && setActivePhoto({ url: child.fotoUrl, nama: child.nama })}
                      className={`w-14 h-14 ${child.jenisKelamin === 'L' ? 'bg-blue-500/20' : 'bg-pink-500/20'} rounded-full flex items-center justify-center text-white font-bold overflow-hidden border-2 border-zinc-800 shadow-sm shrink-0 ${child.fotoUrl ? 'cursor-zoom-in hover:scale-105 transition-transform' : 'cursor-default'}`}
                    >
                      {child.fotoUrl ? <img src={getGDDirectLink(child.fotoUrl)!} alt={child.nama} className="w-full h-full object-cover" /> : child.nama.charAt(0)}
                    </button>
                    <div className="text-center mt-3 flex-1 flex flex-col justify-center min-w-0 w-full">
                      <p className={`font-bold ${child.jenisKelamin === 'L' ? 'text-blue-200' : 'text-pink-200'} text-xs line-clamp-2 leading-tight px-1`}>{child.nama}</p>
                      {child.tglLahir && <p className="text-[10px] text-zinc-400 font-medium mt-1">{hitungUmur(child.tglLahir)} Tahun</p>}
                      {!isCleanView && (
                        <div className="flex justify-center gap-2 mt-2">
                          <button onClick={() => handleAddAnak({ id: child.id, nama: child.nama })} className="text-[10px] font-bold text-blue-400 hover:scale-110 transition-transform">+ Anak</button>
                          {!child.pasanganNama && <button onClick={() => handleAddPasangan({ id: child.id, nama: child.nama, isKK: false, currentGender: child.jenisKelamin })} className="text-[10px] font-bold text-pink-400 hover:scale-110 transition-transform">+ Pasangan</button>}
                        </div>
                      )}
                    </div>
                    {!isCleanView && (
                      <div className="flex gap-2 mt-3 border-t border-zinc-800/50 pt-2 w-full justify-center shrink-0">
                        <button onClick={() => handleEdit({ id: child.id, nama: child.nama, tglLahir: child.tglLahir, fotoUrl: child.fotoUrl, jenisKelamin: child.jenisKelamin, isKK: false, isSpouse: false })} className="p-1.5 text-zinc-500 hover:text-white active:bg-zinc-800 rounded-md transition-colors"><PencilIcon className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete({ id: child.id, isKK: false, isSpouse: false })} className="p-1.5 text-zinc-500 hover:text-red-400 active:bg-zinc-800 rounded-md transition-colors"><TrashIcon className="w-4 h-4" /></button>
                      </div>
                    )}
                  </div>
                  {/* Spouse Node if exists */}
                  {child.pasanganNama && (
                    <>
                      <div className="w-4 h-[2px] bg-zinc-700 relative shrink-0"><HeartIcon className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 text-pink-500 bg-black rounded-full" /></div>
                      <div className={`${child.pasanganJenisKelamin === 'L' ? 'bg-blue-600/10 border-blue-500/30' : 'bg-pink-600/10 border-pink-500/30'} rounded-2xl border shadow-sm flex flex-col items-center p-4 w-[150px] ${isCleanView ? 'h-[160px]' : 'h-[210px]'} transition-all z-10 relative group/spouse`}>
                        <button 
                          onClick={() => child.pasanganFotoUrl && setActivePhoto({ url: child.pasanganFotoUrl, nama: child.pasanganNama! })}
                          className={`w-14 h-14 ${child.pasanganJenisKelamin === 'L' ? 'bg-blue-500/20' : 'bg-pink-500/20'} rounded-full flex items-center justify-center text-white font-bold overflow-hidden border-2 border-zinc-800 shadow-sm shrink-0 ${child.pasanganFotoUrl ? 'cursor-zoom-in hover:scale-105 transition-transform' : 'cursor-default'}`}
                        >
                          {child.pasanganFotoUrl ? <img src={getGDDirectLink(child.pasanganFotoUrl)!} alt={child.pasanganNama} className="w-full h-full object-cover" /> : child.pasanganNama.charAt(0)}
                        </button>
                        <div className="text-center mt-3 flex-1 flex flex-col justify-center min-w-0 w-full">
                          <p className={`font-bold ${child.pasanganJenisKelamin === 'L' ? 'text-blue-200' : 'text-pink-200'} text-xs line-clamp-2 leading-tight px-1`}>{child.pasanganNama}</p>
                          {child.pasanganTglLahir && <p className="text-[10px] text-zinc-400 font-medium mt-1">{hitungUmur(child.pasanganTglLahir)} Tahun</p>}
                        </div>
                        {!isCleanView && (
                          <div className="flex gap-2 mt-3 border-t border-zinc-800/50 pt-2 w-full justify-center shrink-0">
                            <button onClick={() => handleEdit({ id: child.id, nama: child.pasanganNama!, tglLahir: child.pasanganTglLahir, fotoUrl: child.pasanganFotoUrl, jenisKelamin: child.pasanganJenisKelamin!, isKK: false, isSpouse: true })} className="p-1.5 text-zinc-500 hover:text-white active:bg-zinc-800 rounded-md transition-colors"><PencilIcon className="w-4 h-4" /></button>
                            <button onClick={() => handleDelete({ id: child.id, isKK: false, isSpouse: true })} className="p-1.5 text-zinc-500 hover:text-red-400 active:bg-zinc-800 rounded-md transition-colors"><TrashIcon className="w-4 h-4" /></button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
                {/* Vertical Connector to children if any */}
                {anggota.some(a => a.parentId === child.id) && <div className="w-[2px] h-10 bg-zinc-700 mx-auto"></div>}
                {renderTree(child.id)}
              </div>
            </div>
          </li>
        ))}
      </ul>
    );
  };

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center"><div className="flex flex-col items-center gap-4"><div className="w-10 h-10 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div><p className="text-zinc-500 font-medium tracking-tight">Menyiapkan silsilah...</p></div></div>;
  if (!kk) return <div className="min-h-screen bg-black p-8 text-center text-white font-bold">Data tidak ditemukan.</div>;

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      <header className="bg-zinc-900/50 backdrop-blur-md border-b border-zinc-800 sticky top-0 z-50 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2 hover:bg-zinc-800 rounded-xl transition-all text-zinc-400 hover:text-white"><ChevronLeftIcon className="w-6 h-6" /></Link>
            <div><h1 className="text-lg font-bold text-white leading-tight truncate max-w-[120px] sm:max-w-none">Silsilah {kk.nama}</h1><p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Bagan Keturunan</p></div>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center cursor-pointer gap-2 bg-zinc-800 px-3 py-1.5 rounded-full border border-zinc-700 active:bg-zinc-700 transition-colors">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Mode Edit</span>
              <div className="relative inline-flex items-center h-5 w-9">
                <input type="checkbox" checked={!isCleanView} onChange={() => setIsCleanView(!isCleanView)} className="sr-only peer" />
                <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-zinc-900 after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-zinc-400 after:border-zinc-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600 peer-checked:after:bg-white"></div>
              </div>
            </label>
          </div>
        </div>
      </header>

      <main className="w-full px-6 py-16 overflow-x-auto bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900/20 via-black to-black">
        <div className="flex justify-center min-w-max pb-20">
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-0 group/root">
              {/* Root Family Head */}
              <div className={`${kk.jenisKelamin === 'L' ? 'bg-blue-600' : 'bg-pink-600'} rounded-2xl shadow-2xl text-white flex flex-col items-center p-4 w-[150px] ${isCleanView ? 'h-[160px]' : 'h-[210px]'} relative z-20 transition-all border border-white/20`}>
                <button 
                  onClick={() => kk.fotoUrl && setActivePhoto({ url: kk.fotoUrl, nama: kk.nama })}
                  className={`w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-inner border border-white/30 overflow-hidden shrink-0 ${kk.fotoUrl ? 'cursor-zoom-in hover:scale-105 transition-transform' : 'cursor-default'}`}
                >
                  {kk.fotoUrl ? <img src={getGDDirectLink(kk.fotoUrl)!} alt={kk.nama} className="w-full h-full object-cover" /> : kk.nama.charAt(0)}
                </button>
                <div className="text-center mt-3 flex-1 flex flex-col justify-center min-w-0 w-full">
                  <p className="text-[9px] font-bold opacity-70 uppercase tracking-[0.2em] mb-1 shrink-0">Kepala Keluarga</p>
                  <h2 className="text-xs font-black line-clamp-2 px-1 leading-tight">{kk.nama}</h2>
                  {kk.tglLahir && <p className="text-[10px] font-bold opacity-80 mt-1">{hitungUmur(kk.tglLahir)} Tahun</p>}
                  {!isCleanView && (
                    <div className="flex gap-2 mt-2 justify-center">
                      <button onClick={() => handleAddAnak({ id: kk.id, nama: kk.nama })} className="text-[10px] bg-white/20 px-2 py-1 rounded-lg font-bold uppercase transition-all hover:bg-white/30">+ Anak</button>
                      {!kk.pasanganNama && <button onClick={() => handleAddPasangan({ id: kk.id, nama: kk.nama, isKK: true, currentGender: kk.jenisKelamin })} className="text-[10px] bg-white/20 px-2 py-1 rounded-lg font-bold uppercase transition-all hover:bg-white/30">+ Pasangan</button>}
                    </div>
                  )}
                </div>
                {!isCleanView && (
                  <div className="mt-3 pt-2 border-t border-white/20 flex justify-center gap-2 w-full shrink-0">
                    <button onClick={() => handleEdit({ id: kk.id, nama: kk.nama, tglLahir: kk.tglLahir, fotoUrl: kk.fotoUrl, jenisKelamin: kk.jenisKelamin, isKK: true, isSpouse: false })} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"><PencilIcon className="w-4 h-4" /></button>
                  </div>
                )}
              </div>
              {/* Root Spouse */}
              {kk.pasanganNama && (
                <>
                  <div className="w-4 h-[2px] bg-zinc-700 relative shrink-0"><HeartIcon className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 text-pink-500 fill-pink-500 bg-black rounded-full p-0.5" /></div>
                  <div className={`${kk.pasanganJenisKelamin === 'L' ? 'bg-blue-600' : 'bg-pink-600'} rounded-2xl shadow-2xl text-white flex flex-col items-center p-4 w-[150px] ${isCleanView ? 'h-[160px]' : 'h-[210px]'} relative z-20 transition-all border border-white/20`}>
                    <button 
                      onClick={() => kk.pasanganFotoUrl && setActivePhoto({ url: kk.pasanganFotoUrl, nama: kk.pasanganNama! })}
                      className={`w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-inner border border-white/30 overflow-hidden shrink-0 ${kk.pasanganFotoUrl ? 'cursor-zoom-in hover:scale-105 transition-transform' : 'cursor-default'}`}
                    >
                      {kk.pasanganFotoUrl ? <img src={getGDDirectLink(kk.pasanganFotoUrl)!} alt={kk.pasanganNama} className="w-full h-full object-cover" /> : kk.pasanganNama.charAt(0)}
                    </button>
                    <div className="text-center mt-3 flex-1 flex flex-col justify-center min-w-0 w-full">
                      <p className="text-[9px] font-bold opacity-70 uppercase tracking-[0.2em] text-pink-100 mb-1 shrink-0">Pasangan</p>
                      <h2 className="text-xs font-black line-clamp-2 px-1 leading-tight">{kk.pasanganNama}</h2>
                      {kk.pasanganTglLahir && <p className="text-[10px] font-bold opacity-80 mt-1">{hitungUmur(kk.pasanganTglLahir)} Tahun</p>}
                    </div>
                    {!isCleanView && (
                      <div className="mt-3 pt-2 border-t border-white/20 flex justify-center gap-4 w-full shrink-0">
                          <button onClick={() => handleEdit({ id: kk.id, nama: kk.pasanganNama!, tglLahir: kk.pasanganTglLahir, fotoUrl: kk.pasanganFotoUrl, jenisKelamin: kk.pasanganJenisKelamin!, isKK: true, isSpouse: true })} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"><PencilIcon className="w-4 h-4" /></button>
                          <button onClick={() => handleDelete({ id: kk.id, isKK: true, isSpouse: true })} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"><TrashIcon className="w-4 h-4" /></button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
            {anggota.some(a => a.parentId === kk.id) && <div className="w-[2px] h-12 bg-zinc-700 mx-auto"></div>}
            {renderTree(kk.id)}
          </div>
        </div>
      </main>

      {/* Lightbox */}
      {activePhoto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-xl animate-in fade-in duration-300">
          <button onClick={() => setActivePhoto(null)} className="absolute top-6 right-6 p-3 bg-zinc-800 rounded-full text-white hover:bg-zinc-700 transition-colors z-[110]"><XMarkIcon className="w-8 h-8" /></button>
          <div className="relative w-full max-w-2xl px-6 flex flex-col items-center">
            <div className="w-full aspect-square md:aspect-auto md:h-[70vh] rounded-3xl overflow-hidden shadow-2xl border border-zinc-800 bg-black flex items-center justify-center">
              <img src={getGDDirectLink(activePhoto.url)!} alt={activePhoto.nama} className="w-full h-full object-contain" />
            </div>
            <h2 className="mt-6 text-2xl font-black text-white text-center">{activePhoto.nama}</h2>
          </div>
        </div>
      )}

      {/* Modal Tambah Anak */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-zinc-900 w-full max-w-md rounded-3xl shadow-2xl animate-in zoom-in duration-200 overflow-hidden border border-zinc-800">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center text-white"><div><h3 className="text-xl font-bold">Tambah Anak</h3><p className="text-sm text-zinc-500">Orang tua: {selectedParent?.nama}</p></div><button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-500 hover:text-white"><XMarkIcon className="w-6 h-6" /></button></div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Nama Lengkap</label><input type="text" value={namaBaru} onChange={(e) => setNamaBaru(e.target.value)} className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" required /></div>
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Jenis Kelamin</label>
                <div className="flex gap-4 mt-1">
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer has-[:checked]:border-blue-500 transition-all text-zinc-400 has-[:checked]:text-blue-400"><input type="radio" checked={jenisKelaminBaru === 'L'} onChange={() => setJenisKelaminBaru('L')} className="hidden" /><span className="text-sm font-bold">Laki-laki</span></label>
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer has-[:checked]:border-pink-500 transition-all text-zinc-400 has-[:checked]:text-pink-400"><input type="radio" checked={jenisKelaminBaru === 'P'} onChange={() => setJenisKelaminBaru('P')} className="hidden" /><span className="text-sm font-bold">Perempuan</span></label>
                </div>
              </div>
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Tanggal Lahir</label><input type="date" value={tglLahirBaru} onChange={(e) => setTglLahirBaru(e.target.value)} className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Link Foto (GDrive)</label>
                <input type="url" value={fotoBaru} onChange={(e) => setFotoBaru(e.target.value)} placeholder="https://drive.google.com/..." className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                {fotoBaru && (
                  <div className="mt-2 flex justify-center">
                    <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-zinc-800 bg-black flex items-center justify-center">
                      <img src={getGDDirectLink(fotoBaru)!} alt="Preview" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-3 pt-2"><button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 font-semibold text-zinc-400 hover:bg-zinc-800 rounded-xl transition-all">Batal</button><button type="submit" disabled={isAdding || !namaBaru.trim()} className="flex-[2] bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-md transition-all">Simpan</button></div>
            </form>
          </div>
        </div>
      )}

      {isSpouseModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsSpouseModalOpen(false)} />
          <div className="relative bg-zinc-900 w-full max-w-md rounded-3xl shadow-2xl animate-in zoom-in duration-200 overflow-hidden border border-zinc-800">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center text-white"><div><h3 className="text-xl font-bold">Tambah Pasangan</h3><p className="text-sm text-zinc-500">Pasangan dari: {selectedPerson?.nama}</p></div><button onClick={() => setIsSpouseModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-500 hover:text-white"><XMarkIcon className="w-6 h-6" /></button></div>
            <form onSubmit={handleSpouseSubmit} className="p-6 space-y-4">
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Nama Pasangan</label><input type="text" value={namaSpouse} onChange={(e) => setNamaSpouse(e.target.value)} placeholder="Nama Lengkap" className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-pink-500 outline-none" autoFocus required /></div>
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Jenis Kelamin</label>
                <div className="flex gap-4 mt-1">
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer has-[:checked]:border-blue-500 transition-all text-zinc-400 has-[:checked]:text-blue-400"><input type="radio" checked={jkSpouse === 'L'} onChange={() => setJkSpouse('L')} className="hidden" /><span className="text-sm font-bold">Laki-laki</span></label>
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer has-[:checked]:border-pink-500 transition-all text-zinc-400 has-[:checked]:text-pink-400"><input type="radio" checked={jkSpouse === 'P'} onChange={() => setJkSpouse('P')} className="hidden" /><span className="text-sm font-bold">Perempuan</span></label>
                </div>
              </div>
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Tanggal Lahir</label><input type="date" value={tglLahirSpouse} onChange={(e) => setTglLahirSpouse(e.target.value)} className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Link Foto (GDrive)</label>
                <input type="url" value={fotoSpouse} onChange={(e) => setFotoSpouse(e.target.value)} placeholder="https://drive.google.com/..." className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                {fotoSpouse && (
                  <div className="mt-2 flex justify-center">
                    <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-zinc-800 bg-black flex items-center justify-center">
                      <img src={getGDDirectLink(fotoSpouse)!} alt="Preview" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
                    </div>
                  </div>
                )}
              </div>
              <button type="submit" disabled={isAdding || !namaSpouse.trim()} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-md transition-all">Simpan Pasangan</button>
            </form>
          </div>
        </div>
      )}

      {isEditModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsEditModalOpen(false)} />
          <div className="relative bg-zinc-900 w-full max-w-md rounded-3xl shadow-2xl animate-in zoom-in duration-200 overflow-hidden border border-zinc-800">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center text-white"><h3 className="text-xl font-bold">Edit Data</h3><button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-500 hover:text-white"><XMarkIcon className="w-6 h-6" /></button></div>
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Nama</label><input type="text" value={editNama} onChange={(e) => setEditNama(e.target.value)} className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" required /></div>
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Jenis Kelamin</label>
                <div className="flex gap-4 mt-1">
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer has-[:checked]:border-blue-500 transition-all text-zinc-400 has-[:checked]:text-blue-400"><input type="radio" checked={editJk === 'L'} onChange={() => setEditJk('L')} className="hidden" /><span className="text-sm font-bold">Laki-laki</span></label>
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer has-[:checked]:border-pink-500 transition-all text-zinc-400 has-[:checked]:text-pink-400"><input type="radio" checked={editJk === 'P'} onChange={() => setEditJk('P')} className="hidden" /><span className="text-sm font-bold">Perempuan</span></label>
                </div>
              </div>
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Tanggal Lahir</label><input type="date" value={editTglLahir} onChange={(e) => setEditTglLahir(e.target.value)} className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div>
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Link Foto (GDrive)</label>
                <input type="url" value={editFoto} onChange={(e) => setEditFoto(e.target.value)} className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                {editFoto && (
                  <div className="mt-2 flex justify-center">
                    <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-zinc-800 bg-black flex items-center justify-center">
                      <img src={getGDDirectLink(editFoto)!} alt="Preview" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
                    </div>
                  </div>
                )}
              </div>
              <button type="submit" disabled={isAdding || !editNama.trim()} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-md transition-all">{isAdding ? 'Menyimpan...' : 'Perbarui Data'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
