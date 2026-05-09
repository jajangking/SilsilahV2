'use client';

import { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, orderBy, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { PlusIcon, UserIcon, ArrowRightIcon, XMarkIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

interface KepalaKeluarga {
  id: string;
  nama: string;
  jenisKelamin: 'L' | 'P';
}

export default function Home() {
  const [listKK, setListKK] = useState<KepalaKeluarga[]>([]);
  const [loading, setLoading] = useState(true);
  const [namaBaru, setNamaBaru] = useState('');
  const [jenisKelaminBaru, setJenisKelaminBaru] = useState<'L' | 'P'>('L');
  const [isAdding, setIsAdding] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedKK, setSelectedKK] = useState<KepalaKeluarga | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editJk, setEditJk] = useState<'L' | 'P'>('L');

  const fetchKK = async () => {
    try {
      const q = query(collection(db, 'kepala_keluarga'), orderBy('nama', 'asc'));
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as KepalaKeluarga[];
      setListKK(data);
    } catch (error) {
      console.error("Error fetching data: ", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKK();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaBaru.trim()) return;
    setIsAdding(true);
    try {
      await addDoc(collection(db, 'kepala_keluarga'), {
        nama: namaBaru,
        jenisKelamin: jenisKelaminBaru,
        createdAt: new Date()
      });
      setNamaBaru('');
      setJenisKelaminBaru('L');
      setIsModalOpen(false);
      await fetchKK();
    } catch (error) {
      console.error("Error adding document: ", error);
    } finally {
      setIsAdding(false);
    }
  };

  const handleEdit = (kk: KepalaKeluarga) => {
    setSelectedKK(kk);
    setEditNama(kk.nama);
    setEditJk(kk.jenisKelamin || 'L');
    setIsEditModalOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editNama.trim() || !selectedKK) return;
    setIsAdding(true);
    try {
      await updateDoc(doc(db, 'kepala_keluarga', selectedKK.id), {
        nama: editNama,
        jenisKelamin: editJk
      });
      setIsEditModalOpen(false);
      await fetchKK();
    } catch (error) {
      console.error("Error updating document: ", error);
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus kepala keluarga ini?')) return;
    try {
      await deleteDoc(doc(db, 'kepala_keluarga', id));
      await fetchKK();
    } catch (error) {
      console.error("Error deleting document: ", error);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      <header className="bg-zinc-900 border-b border-zinc-800 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">SilsilahApp</h1>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-xl transition-all shadow-sm active:transform active:scale-95 text-sm"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Tambah</span>
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10">
        <section className="mb-10 text-center sm:text-left">
          <h2 className="text-2xl font-bold text-white">Daftar Keluarga</h2>
          <p className="text-zinc-400 mt-1">Kelola data silsilah keluarga Anda dengan mudah.</p>
        </section>

        <section>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 bg-zinc-900 border border-zinc-800 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : listKK.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-zinc-900 rounded-3xl border border-dashed border-zinc-800">
              <div className="bg-zinc-800 p-6 rounded-full mb-4">
                <UserIcon className="w-12 h-12 text-zinc-600" />
              </div>
              <h3 className="text-lg font-semibold text-zinc-400">Belum Ada Data</h3>
              <p className="text-zinc-500 text-sm max-w-[240px] text-center mt-1">Silakan klik tombol "Tambah" di atas.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {listKK.map((kk) => (
                <div key={kk.id} className="bg-zinc-900 rounded-2xl border border-zinc-800 shadow-sm overflow-hidden flex flex-col hover:border-zinc-700 transition-colors">
                  <Link 
                    href={`/keluarga/${kk.id}`}
                    className="flex-1 p-5 flex items-center justify-between active:bg-zinc-800 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 ${kk.jenisKelamin === 'P' ? 'bg-pink-900/30 text-pink-400 border-pink-900/50' : 'bg-blue-900/30 text-blue-400 border-blue-900/50'} rounded-xl flex items-center justify-center font-bold text-xl uppercase border`}>
                        {kk.nama.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-white truncate">{kk.nama}</h3>
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-tight">Kepala Keluarga</p>
                      </div>
                    </div>
                    <ArrowRightIcon className="w-5 h-5 text-zinc-600" />
                  </Link>
                  <div className="flex border-t border-zinc-800 bg-zinc-900/50">
                    <button onClick={() => handleEdit(kk)} className="flex-1 py-3 flex justify-center items-center gap-2 text-xs font-bold text-zinc-400 hover:text-white active:bg-zinc-800 transition-colors border-r border-zinc-800"><PencilIcon className="w-4 h-4" /><span>Edit</span></button>
                    <button onClick={() => handleDelete(kk.id)} className="flex-1 py-3 flex justify-center items-center gap-2 text-xs font-bold text-zinc-400 hover:text-red-400 active:bg-zinc-800 transition-colors"><TrashIcon className="w-4 h-4" /><span>Hapus</span></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Modal Tambah */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-zinc-900 w-full max-w-md rounded-3xl shadow-2xl animate-in zoom-in duration-200 overflow-hidden border border-zinc-800">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center text-white"><h3 className="text-xl font-bold">Tambah Keluarga</h3><button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-500 hover:text-white"><XMarkIcon className="w-6 h-6" /></button></div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div><label className="block text-sm font-semibold text-zinc-400 mb-2">Nama Kepala Keluarga</label><input type="text" value={namaBaru} onChange={(e) => setNamaBaru(e.target.value)} className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" autoFocus required /></div>
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Jenis Kelamin</label>
                <div className="flex gap-4">
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer has-[:checked]:border-blue-500 transition-all text-zinc-400 has-[:checked]:text-blue-400"><input type="radio" checked={jenisKelaminBaru === 'L'} onChange={() => setJenisKelaminBaru('L')} className="hidden" /><span className="text-sm font-bold">Laki-laki</span></label>
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer has-[:checked]:border-pink-500 transition-all text-zinc-400 has-[:checked]:text-pink-400"><input type="radio" checked={jenisKelaminBaru === 'P'} onChange={() => setJenisKelaminBaru('P')} className="hidden" /><span className="text-sm font-bold">Perempuan</span></label>
                </div>
              </div>
              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-md flex justify-center items-center gap-2">{isAdding ? 'Menyimpan...' : <><PlusIcon className="w-5 h-5" /> Simpan Data</>}</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsEditModalOpen(false)} />
          <div className="relative bg-zinc-900 w-full max-w-md rounded-3xl shadow-2xl animate-in zoom-in duration-200 overflow-hidden border border-zinc-800">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center text-white"><h3 className="text-xl font-bold">Edit Nama</h3><button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-500 hover:text-white"><XMarkIcon className="w-6 h-6" /></button></div>
            <form onSubmit={handleUpdate} className="p-6 space-y-4">
              <div><label className="block text-sm font-semibold text-zinc-400 mb-2">Nama Baru</label><input type="text" value={editNama} onChange={(e) => setEditNama(e.target.value)} className="w-full px-4 py-3 bg-black border border-zinc-800 text-white rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" autoFocus required /></div>
              <div><label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Jenis Kelamin</label>
                <div className="flex gap-4">
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer has-[:checked]:border-blue-500 transition-all text-zinc-400 has-[:checked]:text-blue-400"><input type="radio" checked={editJk === 'L'} onChange={() => setEditJk('L')} className="hidden" /><span className="text-sm font-bold">Laki-laki</span></label>
                  <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-black border border-zinc-800 rounded-xl cursor-pointer has-[:checked]:border-pink-500 transition-all text-zinc-400 has-[:checked]:text-pink-400"><input type="radio" checked={editJk === 'P'} onChange={() => setEditJk('P')} className="hidden" /><span className="text-sm font-bold">Perempuan</span></label>
                </div>
              </div>
              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-md">{isAdding ? 'Menyimpan...' : 'Perbarui Nama'}</button>
            </form>
          </div>
        </div>
      )}

      <footer className="py-10 text-center text-zinc-600 text-sm">
        &copy; 2024 Silsilah Keluarga App &bull; Powered by Firebase
      </footer>
    </div>
  );
}
