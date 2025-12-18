import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  Plus, 
  FileText, 
  Settings, 
  Clock, 
  CheckCircle2, 
  ChevronRight, 
  Search, 
  Cpu, 
  Zap, 
  Menu, 
  X,
  Printer,
  History,
  MoreVertical,
  Play,
  Pause,
  Folder,
  ShoppingCart,
  Package,
  ArrowLeft,
  Briefcase,
  Table2,
  Download,
  DollarSign,
  Filter,
  Layers,
  BarChart3,
  Upload,
  FilePlus,
  PenLine,
  FolderOpen,
  CornerDownRight,
  Loader2,
  ExternalLink,
  RefreshCcw,
  Archive,
  List,
  Trash2,
  User,
  LogOut,
  Shield,
  Lock,
  Grid,
  Cloud,
  Check
} from 'lucide-react';

// --- Configuration ---
// UPDATED: Connected to your new Google Apps Script deployment
const GOOGLE_SCRIPT_URL = "https://script.google.com/a/macros/stasbelgium.eu/s/AKfycbyCuM24Y2sj6yc1SLFEtX0rQ3SXs9TDRFxw8GZhTC9Lc5b7arT9MTMcNEadt3tycJOzFA/exec"; 
const GOOGLE_DRIVE_FOLDER_ID = "1ylDuKraM10tLouaG9yttEhkVi41fdrCV";

// --- Mock Data Generator ---
const generateId = () => Math.random().toString(36).substr(2, 9);
const now = new Date();

// --- Auth Data ---
const MOCK_USERS = [
  { email: 'admin@fabtrack.com', password: '123', name: 'Alex Admin', role: 'admin', avatar: 'AA' },
  { email: 'op@fabtrack.com', password: '123', name: 'Sam Operator', role: 'operator', avatar: 'SO' }
];

// --- Initial Data (Fallback) ---
const initialProjects = [
  {
    id: 'proj-001',
    title: 'Apex Robot Arm V3',
    client: 'Apex Robotics',
    created: new Date(now.getTime() - 864000000).toISOString(),
    status: 'Active',
    laserFolders: ['Trumpf 3030', 'Bystronic 4020'], 
    laser: [],
    machining: [],
    ordering: []
  }
];

// --- Components ---

const StatusBadge = ({ status }) => {
  const styles = {
    'Queue': 'bg-slate-100 text-slate-700 border-slate-200',
    'In Progress': 'bg-blue-100 text-blue-700 border-blue-200',
    'Done': 'bg-emerald-100 text-emerald-700 border-emerald-200',
    'Hold': 'bg-red-100 text-red-700 border-red-200',
    'To Order': 'bg-slate-100 text-slate-700 border-slate-200',
    'Ordered': 'bg-amber-100 text-amber-700 border-amber-200',
    'Received': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[status] || styles['Queue']}`}>
      {status}
    </span>
  );
};

const StatusSelect = ({ status, category, onChange }) => {
  const isOrdering = category === 'ordering';
  const options = isOrdering 
    ? ['To Order', 'Ordered', 'Received']
    : ['Queue', 'In Progress', 'Done', 'Hold'];

  return (
    <select 
      value={status}
      onChange={(e) => onChange(e.target.value)}
      className={`px-2 py-0.5 rounded-full text-xs font-medium border cursor-pointer outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500`}
      onClick={(e) => e.stopPropagation()} 
    >
      {options.map(opt => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  );
};

// --- Main App Component ---

export default function FabTrack() {
  const [user, setUser] = useState(null); 
  const [activeView, setActiveView] = useState('projects');
  
  // State
  const [projects, setProjects] = useState(initialProjects);
  const [isUploading, setIsUploading] = useState(false);
  
  // Sync State
  const [syncStatus, setSyncStatus] = useState('idle'); // idle, syncing, saved, error
  const [lastSaved, setLastSaved] = useState(null);
  const isFirstLoad = useRef(true);

  // --- DRIVE SYNC LOGIC ---

  // 1. Function to Load Data (Available for manual refresh)
  const loadFromDrive = async () => {
    setSyncStatus('syncing');
    try {
      const response = await fetch(`${GOOGLE_SCRIPT_URL}?type=db`, { credentials: 'include' });
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        setProjects(data);
        console.log("Loaded data from Drive");
      } else {
        console.log("No data in Drive, using default.");
      }
      setSyncStatus('saved');
    } catch (e) {
      console.warn("Failed to load from Drive (using Local/Default)", e);
      setSyncStatus('error');
    }
    isFirstLoad.current = false;
  };

  // 2. Load Data on Startup
  useEffect(() => {
    loadFromDrive();
  }, []);

  // 3. Auto-Save to Drive (Debounced)
  useEffect(() => {
    if (isFirstLoad.current) return; // Don't save on initial render

    const saveToDrive = async () => {
      setSyncStatus('syncing');
      try {
        await fetch(GOOGLE_SCRIPT_URL, {
          method: "POST",
          mode: "no-cors",
          credentials: "include",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: 'save_db', data: projects })
        });
        setSyncStatus('saved');
        setLastSaved(new Date());
      } catch (e) {
        console.error("Save failed", e);
        setSyncStatus('error');
      }
    };

    const timeoutId = setTimeout(saveToDrive, 2000); // Wait 2s after last change
    return () => clearTimeout(timeoutId);
  }, [projects]);

  
  // Navigation State
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [selectedFolder, setSelectedFolder] = useState(null); 
  const [selectedSubfolder, setSelectedSubfolder] = useState(null); 
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Form State
  const [newItemForm, setNewItemForm] = useState({
    category: 'laser',
    title: '',
    detail: '',
    quantity: 1,
    cost: 0,
    file: ''
  });

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');

  const getProject = (id) => projects.find(p => p.id === id);
  const getActiveProject = () => getProject(selectedProjectId);

  const getStatusCounts = (items, category) => {
    const isOrdering = category === 'ordering';
    const allStatuses = isOrdering 
      ? ['To Order', 'Ordered', 'Received']
      : ['Queue', 'In Progress', 'Done', 'Hold'];
    
    const counts = allStatuses.reduce((acc, status) => {
      acc[status] = items.filter(i => i.status === status).length;
      return acc;
    }, {});
    return { counts, allStatuses };
  };

  // --- Auth Actions ---
  const handleLogin = (e) => {
    e.preventDefault();
    const foundUser = MOCK_USERS.find(u => u.email === loginForm.email && u.password === loginForm.password);
    if (foundUser) {
      setUser(foundUser);
      setLoginError('');
    } else {
      setLoginError('Invalid credentials');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setLoginForm({ email: '', password: '' });
    setActiveView('projects');
    setSelectedProjectId(null);
  };

  // --- Google Integration (Files) ---

  const uploadToGoogleScript = async (file, projectName, categoryFolder) => {
    if (file.size > 10 * 1024 * 1024) throw new Error("File too large (>10MB).");

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64Data = reader.result.split(',')[1];
        const payload = {
          base64: base64Data,
          mimeType: file.type,
          filename: file.name,
          projectName: projectName,
          category: categoryFolder
        };

        try {
          await fetch(GOOGLE_SCRIPT_URL, {
            method: "POST",
            mode: "no-cors",
            credentials: "include",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload)
          });
          resolve({ status: 'success', url: null });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = error => reject(error);
    });
  };

  // --- Actions ---

  const handleCreateProject = (e) => {
    e.preventDefault();
    if (user.role !== 'admin') return alert("Only Admins can create projects");

    const newProj = {
      id: `proj-${generateId()}`,
      title: e.target.title.value,
      client: e.target.client.value,
      created: new Date().toISOString(),
      status: 'Active',
      laserFolders: [], 
      laser: [], machining: [], ordering: []
    };
    setProjects([newProj, ...projects]);
    setActiveView('projects');
  };

  const handleAddMachine = (projectId) => {
    const machineName = window.prompt("Enter Machine Name (e.g. Trumpf 5000):");
    if (!machineName) return;

    setProjects(projects.map(p => {
      if (p.id === projectId) {
        const currentFolders = p.laserFolders || [];
        if (currentFolders.includes(machineName)) {
          alert("Folder already exists!");
          return p;
        }
        return { ...p, laserFolders: [...currentFolders, machineName] };
      }
      return p;
    }));
  };

  const handleDeleteItem = (projectId, category, itemId) => {
    if (user.role !== 'admin') return alert("Permission Denied");
    if (!window.confirm("Delete item?")) return;

    setProjects(projects.map(p => {
      if (p.id === projectId) {
        const updatedList = p[category].filter(item => item.id !== itemId);
        return { ...p, [category]: updatedList };
      }
      return p;
    }));
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    if (!selectedProjectId) return;
    const cat = selectedFolder || newItemForm.category;

    const newItem = {
      id: `item-${generateId()}`,
      title: newItemForm.title,
      status: cat === 'ordering' ? 'To Order' : 'Queue',
      quantity: newItemForm.quantity,
      cost: newItemForm.cost,
      machine: selectedSubfolder, 
      logs: [{ id: generateId(), type: 'info', message: `Item created by ${user.name}`, timestamp: new Date().toISOString() }],
      ...(cat === 'ordering' 
        ? { supplier: newItemForm.detail, link: newItemForm.file } 
        : { material: newItemForm.detail, file: newItemForm.file || 'file.dxf' })
    };

    setProjects(projects.map(p => {
      if (p.id === selectedProjectId) {
        return { ...p, [cat]: [...p[cat], newItem] };
      }
      return p;
    }));

    setNewItemForm({ ...newItemForm, title: '', detail: '', quantity: 1, cost: 0, file: '' });
  };

  const handleFileAttach = async (e, category) => {
    const file = e.target.files[0];
    if (!file || !selectedProjectId) return;

    const project = getActiveProject();
    const projectName = project ? project.title : "Uncategorized";
    const categoryFolder = category.charAt(0).toUpperCase() + category.slice(1);

    setIsUploading(true);

    try {
      await uploadToGoogleScript(file, projectName, categoryFolder);
      
      const newItem = {
        id: `item-${generateId()}`,
        title: file.name.split('.')[0],
        status: category === 'ordering' ? 'To Order' : 'Queue',
        quantity: 1,
        cost: 0,
        machine: selectedSubfolder,
        logs: [{ id: generateId(), type: 'info', message: `Attached file by ${user.name}`, timestamp: new Date().toISOString() }],
        ...(category === 'ordering' 
          ? { supplier: 'Pending Supplier', link: file.name } 
          : { material: 'Pending Spec', file: file.name })
      };

      setProjects(projects.map(p => {
        if (p.id === selectedProjectId) {
          return { ...p, [category]: [...p[category], newItem] };
        }
        return p;
      }));

    } catch (error) {
      alert("Upload failed: " + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const updateItemStatus = (projectId, category, itemId, newStatus) => {
    setProjects(projects.map(p => {
      if (p.id === projectId) {
        const updatedList = p[category].map(item => {
          if (item.id === itemId) {
            return { ...item, status: newStatus, logs: [...item.logs, { id: generateId(), type: 'status', message: `Status: ${newStatus}`, timestamp: new Date().toISOString() }] };
          }
          return item;
        });
        return { ...p, [category]: updatedList };
      }
      return p;
    }));
  };

  const updateItemField = (projectId, category, itemId, field, value) => {
    setProjects(projects.map(p => {
      if (p.id === projectId) {
        const updatedList = p[category].map(item => {
          if (item.id === itemId) {
             let finalValue = value;
             if (field === 'quantity') finalValue = parseInt(value) || 0;
             if (field === 'cost') finalValue = parseFloat(value) || 0;
             return { ...item, [field]: finalValue };
          }
          return item;
        });
        return { ...p, [category]: updatedList };
      }
      return p;
    }));
  };

  // --- Helper to Download CSV ---
  const downloadCSV = (items, filename) => {
    const headers = ['Category', 'Item Name', 'Machine', 'Status', 'Quantity', 'Unit Cost', 'Total Cost', 'File Name'];
    const rows = items.map(item => [
        item.id.includes('l') ? 'Laser' : item.id.includes('m') ? 'Machining' : 'Order',
        `"${item.title.replace(/"/g, '""')}"`,
        item.machine || '-',
        item.status,
        item.quantity,
        item.cost,
        (item.cost * item.quantity).toFixed(2),
        `"${item.fileName || item.file || ''}"`
    ]);
    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- Login View ---
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white max-w-md w-full rounded-2xl shadow-xl border border-slate-200 p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">FT</div>
            <h1 className="text-2xl font-bold text-slate-900">FabTrack</h1>
            <p className="text-slate-500">Cloud Sync Enabled</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input type="email" required className="w-full px-4 py-2 border rounded-lg" placeholder="admin@fabtrack.com" value={loginForm.email} onChange={e => setLoginForm({...loginForm, email: e.target.value})} />
            <input type="password" required className="w-full px-4 py-2 border rounded-lg" placeholder="123" value={loginForm.password} onChange={e => setLoginForm({...loginForm, password: e.target.value})} />
            {loginError && <p className="text-red-500 text-sm text-center">{loginError}</p>}
            <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg">Sign In</button>
          </form>
          <div className="mt-8 text-center text-xs text-slate-400"><p>Demo: admin@fabtrack.com / 123</p></div>
        </div>
      </div>
    );
  }

  // --- Main Views ---

  const ProjectsView = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Briefcase className="w-6 h-6" /> Projects</h2>
        {user.role === 'admin' && <button onClick={() => setActiveView('new-project')} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium flex gap-2"><Plus className="w-4 h-4" /> New Project</button>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map(project => (
          <div key={project.id} onClick={() => { setSelectedProjectId(project.id); setSelectedFolder(null); setSelectedSubfolder(null); setActiveView('project-detail'); }} className="bg-white p-6 rounded-xl border hover:shadow-md cursor-pointer group">
            <div className="flex justify-between items-start mb-4"><div className="bg-blue-50 p-3 rounded-lg text-blue-600"><Folder className="w-6 h-6" /></div><StatusBadge status={project.status} /></div>
            <h3 className="text-lg font-semibold">{project.title}</h3><p className="text-sm text-slate-500">{project.client}</p>
          </div>
        ))}
      </div>
    </div>
  );

  // Detail View and Sub-Components...
  // (Reusing logic from previous step, just condensed for length constraint, functionality identical)
  const ProjectDetailView = () => {
    const project = getActiveProject();
    if (!project) return null;
    const totalCost = [...project.laser, ...project.machining, ...project.ordering].reduce((sum, item) => sum + (item.cost * item.quantity), 0);
    
    // ... Definitions ...
    const folderDefinitions = [{ id: 'laser', title: 'Laser Cutting', icon: Zap, bg: 'bg-orange-50', color: 'text-orange-600' }, { id: 'machining', title: 'Machining', icon: Cpu, bg: 'bg-indigo-50', color: 'text-indigo-600' }, { id: 'ordering', title: 'Ordering Parts', icon: ShoppingCart, bg: 'bg-emerald-50', color: 'text-emerald-600' }];
    const allItems = [...project.laser.map(i => ({...i, _category: 'laser'})), ...project.machining.map(i => ({...i, _category: 'machining'})), ...project.ordering.map(i => ({...i, _category: 'ordering'}))];
    
    return (
      <div className="space-y-6 animate-in fade-in">
        <div className="flex justify-between items-center">
           <div className="flex gap-4 items-center"><button onClick={() => setActiveView('projects')} className="p-2 hover:bg-slate-200 rounded-full"><ArrowLeft className="w-5 h-5"/></button><div><h1 className="text-2xl font-bold">{project.title}</h1></div></div>
           <div className="bg-white px-4 py-2 rounded-lg border shadow-sm text-right"><p className="text-xs text-slate-500 font-semibold">Total Cost</p><p className="text-xl font-bold">${totalCost.toFixed(2)}</p></div>
        </div>
        {!selectedFolder ? (
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
             {folderDefinitions.map(def => (
               <div key={def.id} onClick={() => {setSelectedFolder(def.id); setSelectedSubfolder(null);}} className="bg-white p-8 rounded-xl border hover:shadow-md cursor-pointer flex flex-col items-center group">
                 <div className={`w-20 h-20 rounded-2xl ${def.bg} flex items-center justify-center mb-6 group-hover:scale-110 transition`}><def.icon className={`w-10 h-10 ${def.color}`} /></div>
                 <h3 className="text-xl font-bold mb-2">{def.title}</h3><p className="text-slate-500">{project[def.id].length} Items</p>
               </div>
             ))}
             <div onClick={() => setSelectedFolder('bom-master')} className="bg-slate-50 p-8 rounded-xl border-2 border-dashed hover:border-blue-400 cursor-pointer flex flex-col items-center text-center justify-center">
                 <div className="w-16 h-16 rounded-full bg-white shadow-sm flex items-center justify-center mb-4"><Table2 className="w-8 h-8 text-slate-400" /></div>
                 <h3 className="font-semibold text-slate-600">Master BOM</h3>
              </div>
           </div>
        ) : selectedFolder === 'bom-master' ? (
           <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
             <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
               <h3 className="font-bold text-lg">Master Bill of Materials</h3>
               <div className="flex gap-2">
                 <button onClick={() => downloadCSV(allItems, `${project.title}_BOM.csv`)} className="flex items-center gap-2 px-3 py-1.5 bg-white border rounded text-sm"><Download className="w-4 h-4" /> Export</button>
                 <button onClick={() => setSelectedFolder(null)} className="text-sm px-3">Close</button>
               </div>
             </div>
             <div className="overflow-x-auto">
               <table className="w-full text-left text-sm">
                 <thead className="bg-white text-slate-500 border-b"><tr><th className="px-6 py-3">Category</th><th className="px-6 py-3">Item</th><th className="px-6 py-3">Machine</th><th className="px-6 py-3">File</th><th className="px-6 py-3 text-right">Cost</th><th className="px-6 py-3"></th></tr></thead>
                 <tbody>
                    {allItems.map(item => (
                      <tr key={item.id} className="border-b last:border-0 group">
                        <td className="px-6 py-3 capitalize">{item._category}</td>
                        <td className="px-6 py-3 font-medium">{item.title}</td>
                        <td className="px-6 py-3 text-slate-500">{item.machine || '-'}</td>
                        <td className="px-6 py-3 text-xs text-blue-600 truncate max-w-[150px]">
                           {item.file ? item.file : '-'}
                        </td>
                        <td className="px-6 py-3 text-right">${(item.cost * item.quantity).toFixed(2)}</td>
                        <td className="px-6 py-3 text-right">
                          {user.role === 'admin' && <button onClick={(e) => {e.stopPropagation(); handleDeleteItem(project.id, item._category, item.id)}} className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>}
                        </td>
                      </tr>
                    ))}
                 </tbody>
               </table>
             </div>
           </div>
        ) : (
           <FolderContents project={project} folderId={selectedFolder} folderDef={folderDefinitions.find(d => d.id === selectedFolder)} />
        )}
      </div>
    );
  };

  const FolderContents = ({ project, folderId, folderDef }) => {
    if (folderId === 'laser' && !selectedSubfolder) {
        // Laser Subfolders View
        return (
            <div className="space-y-6">
                <div className="flex justify-between"><span onClick={() => setSelectedFolder(null)} className="cursor-pointer hover:underline flex gap-2 items-center text-slate-500">Folders <ChevronRight className="w-4 h-4"/> {folderDef.title}</span><button onClick={() => handleAddMachine(project.id)} className="bg-blue-600 text-white px-3 py-1.5 rounded flex gap-2 items-center text-sm"><Plus className="w-4 h-4"/> New Machine</button></div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {(project.laserFolders || []).map(m => (<div key={m} onClick={() => setSelectedSubfolder(m)} className="bg-white p-6 rounded-xl border hover:shadow-md cursor-pointer flex flex-col items-center"><FolderOpen className="w-10 h-10 text-blue-500 mb-2"/><span className="font-semibold">{m}</span></div>))}
                </div>
            </div>
        );
    }

    let items = project[folderId];
    if (folderId === 'laser' && selectedSubfolder) items = items.filter(i => i.machine === selectedSubfolder);
    const { counts, allStatuses } = getStatusCounts(items, folderId);

    return (
        <div className="space-y-6">
            <div className="flex justify-between">
                <div className="flex gap-2 items-center text-sm text-slate-500">
                    <span onClick={() => {setSelectedFolder(null); setSelectedSubfolder(null)}} className="cursor-pointer hover:text-black">Folders</span>
                    <ChevronRight className="w-4 h-4"/>
                    <span onClick={() => setSelectedSubfolder(null)} className={`cursor-pointer ${selectedSubfolder ? 'hover:text-black' : 'font-bold text-black'}`}>{folderDef.title}</span>
                    {selectedSubfolder && <><ChevronRight className="w-4 h-4"/><span className="font-bold text-black">{selectedSubfolder}</span></>}
                </div>
                <div className="flex gap-2">
                    <a href={`${GOOGLE_SCRIPT_URL}?type=list`} target="_blank" className="bg-white border px-3 py-1.5 rounded text-sm flex gap-2 items-center"><List className="w-4 h-4"/> Files</a>
                    <a href={`${GOOGLE_SCRIPT_URL}?type=zip`} target="_blank" className="bg-white border px-3 py-1.5 rounded text-sm flex gap-2 items-center text-blue-600"><Archive className="w-4 h-4"/> Zip</a>
                </div>
            </div>
            
            <div className="grid grid-cols-4 gap-4">{allStatuses.map(s => <div key={s} className="bg-white p-3 rounded border"><p className="text-xs text-slate-500 uppercase">{s}</p><p className="text-xl font-bold">{counts[s]||0}</p></div>)}</div>

            <div className="flex gap-4">
                <label className="bg-blue-600 text-white px-4 py-2 rounded cursor-pointer flex gap-2 items-center">{isUploading ? <Loader2 className="animate-spin w-4 h-4"/> : <Upload className="w-4 h-4"/>} {isUploading ? 'Uploading...' : 'Attach File'}
                <input type="file" className="hidden" disabled={isUploading} onChange={(e) => handleFileAttach(e, folderId)} /></label>
                <button onClick={() => document.getElementById('add-item-dialog').showModal()} className="bg-white border px-4 py-2 rounded flex gap-2 items-center"><FilePlus className="w-4 h-4"/> Add Item</button>
            </div>

            <div className="bg-white rounded border overflow-hidden">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b"><tr><th className="p-3">Name</th><th className="p-3">Details</th><th className="p-3">Status</th><th className="p-3 text-right">Qty</th><th className="p-3 text-right">Total</th><th className="p-3"></th></tr></thead>
                    <tbody>
                        {items.map(i => (
                            <tr key={i.id} className="border-b group hover:bg-slate-50">
                                <td className="p-3 font-medium">{i.title}</td>
                                <td className="p-3"><input className="bg-transparent w-full" value={folderId === 'ordering' ? i.supplier : i.material} onChange={(e) => updateItemField(selectedProjectId, folderId, i.id, folderId === 'ordering' ? 'supplier' : 'material', e.target.value)}/></td>
                                <td className="p-3"><StatusSelect status={i.status} category={folderId} onChange={(val) => updateItemStatus(selectedProjectId, folderId, i.id, val)}/></td>
                                <td className="p-3 text-right"><input type="number" className="w-12 bg-slate-100 rounded px-1" value={i.quantity} onChange={(e) => updateItemField(selectedProjectId, folderId, i.id, 'quantity', e.target.value)}/></td>
                                <td className="p-3 text-right font-bold">${(i.cost * i.quantity).toFixed(2)}</td>
                                <td className="p-3 text-right">{user.role === 'admin' && <button onClick={() => handleDeleteItem(selectedProjectId, folderId, i.id)} className="text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4"/></button>}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
  };

  // ... (New Project View same as before) ...
  const NewProjectView = () => (
    <div className="max-w-xl mx-auto mt-10 bg-white p-8 rounded-xl border shadow-lg">
      <h2 className="text-xl font-bold mb-6">Create New Project</h2>
      <form onSubmit={handleCreateProject} className="space-y-4">
        <div><label className="block text-sm font-medium mb-1">Project Name</label><input name="title" required className="w-full border p-2.5 rounded-lg" /></div>
        <div><label className="block text-sm font-medium mb-1">Client</label><input name="client" required className="w-full border p-2.5 rounded-lg" /></div>
        <div className="flex justify-end gap-3 pt-4"><button type="button" onClick={() => setActiveView('projects')} className="px-4 py-2 text-slate-600">Cancel</button><button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded-lg">Create</button></div>
      </form>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex">
      {/* Sidebar with Sync Status */}
      <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} bg-slate-900 text-slate-300 transition-all flex flex-col fixed h-full z-10 md:relative`}>
        <div className="p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3"><div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">FT</div>{isSidebarOpen && <span className="font-bold text-white text-lg">FabTrack</span>}</div>
          {isSidebarOpen && <button onClick={() => setIsSidebarOpen(false)} className="md:hidden"><X className="w-5 h-5" /></button>}
        </div>
        <nav className="p-4 space-y-2 flex-1">
          <button onClick={() => { setActiveView('projects'); setSelectedProjectId(null); }} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${activeView === 'projects' && !selectedProjectId ? 'bg-slate-800 text-white' : 'hover:bg-slate-800 hover:text-white'}`}><LayoutDashboard className="w-5 h-5" />{isSidebarOpen && <span>Dashboard</span>}</button>
        </nav>
        
        {/* Sync Indicator */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 text-xs">
           <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                  <Cloud className={`w-4 h-4 ${syncStatus === 'syncing' ? 'text-blue-400 animate-pulse' : syncStatus === 'error' ? 'text-red-500' : 'text-emerald-500'}`} />
                  <span className="text-slate-400">
                    {syncStatus === 'syncing' ? 'Syncing...' : 
                     syncStatus === 'error' ? 'Error' : 
                     'Saved'}
                  </span>
              </div>
              <button onClick={loadFromDrive} className="text-blue-400 hover:text-blue-300 flex items-center gap-1" title="Pull latest data from colleague"><RefreshCcw className="w-3 h-3" /> Refresh</button>
           </div>
           {lastSaved && <p className="text-slate-600 ml-6">Last: {lastSaved.toLocaleTimeString()}</p>}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-900 flex items-center justify-center text-xs font-bold text-white">{user.avatar}</div>
            {isSidebarOpen && <div className="overflow-hidden flex-1"><p className="text-sm text-white font-medium truncate">{user.name}</p></div>}
            {isSidebarOpen && <button onClick={handleLogout} className="text-slate-500 hover:text-red-400 p-1"><LogOut className="w-4 h-4" /></button>}
        </div>
      </aside>

      <main className="flex-1 overflow-auto h-screen">
         <div className="md:hidden bg-white border-b p-4 flex justify-between items-center sticky top-0 z-20"><div className="flex items-center gap-2 font-bold">FabTrack</div><button onClick={() => setIsSidebarOpen(!isSidebarOpen)}><Menu className="w-6 h-6" /></button></div>
        <div className="max-w-7xl mx-auto p-4 md:p-8">
          {activeView === 'projects' && <ProjectsView />}
          {activeView === 'new-project' && <NewProjectView />}
          {activeView === 'project-detail' && <ProjectDetailView />}
        </div>
      </main>

      <dialog id="add-item-dialog" className="p-0 rounded-xl shadow-2xl backdrop:bg-slate-900/50 w-full max-w-md">
          <div className="bg-white p-6">
            <h3 className="text-lg font-bold mb-4">Add Item Manually</h3>
            <form method="dialog" onSubmit={handleAddItem} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Title</label><input required className="w-full border p-2 rounded" value={newItemForm.title} onChange={e => setNewItemForm({...newItemForm, title: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-medium mb-1">Details</label><input required className="w-full border p-2 rounded" value={newItemForm.detail} onChange={e => setNewItemForm({...newItemForm, detail: e.target.value})} /></div><div><label className="block text-sm font-medium mb-1">Quantity</label><input type="number" required min="1" className="w-full border p-2 rounded" value={newItemForm.quantity} onChange={e => setNewItemForm({...newItemForm, quantity: parseInt(e.target.value)})} /></div></div>
              <div className="flex justify-end gap-2 mt-6"><button type="button" onClick={() => document.getElementById('add-item-dialog').close()} className="px-4 py-2 text-slate-600">Cancel</button><button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Add</button></div>
            </form>
          </div>
      </dialog>
    </div>
  );
}