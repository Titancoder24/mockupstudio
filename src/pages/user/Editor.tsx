import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useDropzone } from 'react-dropzone';
import {
    Upload,
    Download,
    Palette,
    RotateCcw,
    Maximize,
    ChevronRight,
    ChevronLeft,
    Share2,
    Plus,
    Sun,
    Moon,
    Type,
    Trash2,
    Search,
    Minus,
    Zap,
    Box,
    Image as ImageIcon,
    Save,
    RefreshCw,
    Sparkles,
    Play
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import Scene from "@/components/editor/Scene";
import { useParams, useNavigate } from "react-router-dom";
import { ProjectService } from "@/lib/projects";
import { toast } from "sonner";
import { saveMedia, getMedia } from "@/lib/db";

import { DEVICE_REGISTRY, ANIMATION_REGISTRY } from "@/lib/registry";

const PRO_FONTS = [
    { name: 'Outfit', url: 'https://fonts.gstatic.com/s/outfit/v11/Q_3ORV9S29qW23L2U192P_n7z_A.woff' },
    { name: 'Inter', url: 'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGkyMZhrib2Bg-4.woff' },
    { name: 'Playfair', url: 'https://fonts.gstatic.com/s/playfairdisplay/v30/nuFvD7K6E1n0be_9m9TMRyM_mSAnF6SBO73m9B7f7t7pt7P5.woff' },
    { name: 'Space Mono', url: 'https://fonts.gstatic.com/s/spacemono/v12/i74Mm6SW_3LUnx9S09BqN7j_H20.woff' },
    { name: 'Bebas Neue', url: 'https://fonts.gstatic.com/s/bebasneue/v14/JTUSjIg69CK48gW7PXoo9WlhyyTh89Y.woff' },
    { name: 'Plus Jakarta', url: 'https://fonts.gstatic.com/s/plusjakartasans/v3/L0xoDFK_C46_m_WjjWPlMOfR70ba.woff' },
    { name: 'Unbounded', url: 'https://fonts.gstatic.com/s/unbounded/v3/slant=0,wght=400,100_1000.woff' },
    { name: 'Montserrat', url: 'https://fonts.gstatic.com/s/montserrat/v25/JTUSjIg69CK48gWW7PXoo9WlhyyTh89Y.woff' },
    { name: 'Syne', url: 'https://fonts.gstatic.com/s/syne/v22/8ufC9m9S29qW23L2U192P_n7z_A.woff' },
];

const ENV_COLORS = [
    '#050505', '#f4f7f6', '#1a1a1a', '#3b82f6', '#8b5cf6', '#ef4444',
    '#10b981', '#fbbf24', '#f97316', '#ec4899', '#6366f1', '#14b8a6',
    '#22c55e', '#a855f7', '#0ea5e9', '#f43f5e', '#d946ef', '#84cc16',
    '#475569', '#0f172a', '#ffffff', '#e2e8f0', '#94a3b8', '#1e293b',
    '#020617', '#7c3aed', '#db2777', '#2563eb', '#059669', '#d97706'
];

const MEDIA_PRESETS = [
    { id: 'app-1', name: 'Mobile App', url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&q=80&w=800', type: 'image' },
    { id: 'web-1', name: 'SaaS Platform', url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=800', type: 'image' },
    { id: 'grad-1', name: 'Abstract Gradient', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=800', type: 'image' },
    { id: 'code-1', name: 'Code Editor', url: 'https://images.unsplash.com/photo-1587620962725-abab7fe55159?auto=format&fit=crop&q=80&w=800', type: 'image' },
    { id: 'video-1', name: 'Tech Loop', url: 'https://cdn.pixabay.com/video/2021/08/21/85805-591461944_tiny.mp4', type: 'video' },
];

interface TextLayer {
    id: string
    text: string
    font: string
    fontSize: number
    color: string
    position: [number, number, number]
}

export default function Editor() {
    const [activeTab, setActiveTab] = useState("device");
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [isExporting, setIsExporting] = useState(false);
    const [uiTheme, setUiTheme] = useState<'dark' | 'light'>('dark');


    // Project Info
    const { id } = useParams();
    const navigate = useNavigate();
    const [projectName, setProjectName] = useState("Untitled Space");

    // Scene State
    const [deviceType, setDeviceType] = useState<'phone' | 'laptop' | 'tablet' | 'watch' | 'custom'>('phone');
    const [mockupColor, setMockupColor] = useState('#1a1a1a');
    const [bgColor, setBgColor] = useState('#ffffff');
    const [isMoving, setIsMoving] = useState(true);
    const [zoom, setZoom] = useState(8);
    const [animationType, setAnimationType] = useState('float');
    const [isClay, setIsClay] = useState(false);
    const [rotation] = useState<[number, number, number]>([0, 0, 0]);
    const [selectedDeviceId, setSelectedDeviceId] = useState<string>("iphone-15-pro");

    // Media State
    const [mediaUrl, setMediaUrl] = useState<string | undefined>();
    const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
    const [logoUrl, setLogoUrl] = useState<string | undefined>();

    // Text Selection State
    const [textLayers, setTextLayers] = useState<TextLayer[]>([]);
    const [activeTextId, setActiveTextId] = useState<string | null>(null);

    // Load Project & Meshes
    useEffect(() => {
        console.log('[Editor] Loading project with ID:', id);
        if (id) {
            const project = ProjectService.getProjectById(id);
            console.log('[Editor] Retrieved project data:', project);
            if (project) {
                setProjectName(project.name);
                setDeviceType(project.deviceType);
                setMockupColor(project.mockupColor);
                setBgColor(project.backgroundColor);
                setIsMoving(project.isMoving);
                setZoom(project.zoom);
                setAnimationType(project.animationType);
                setMediaUrl(project.mediaUrl);
                setMediaType(project.mediaType || 'image');
                setLogoUrl(project.logoUrl);
                setIsClay(project.isClay || false);
                setTextLayers(project.textLayers);
                if (project.deviceId) setSelectedDeviceId(project.deviceId);
                console.log('[Editor] State updated from project data');
            } else {
                console.warn('[Editor] Project not found in Local Vault');
            }
        }
    }, [id]);

    const handleSave = useCallback(() => {
        if (!id) return;
        const result = ProjectService.saveProject({
            id,
            name: projectName,
            deviceType,
            mockupColor,
            backgroundColor: bgColor,
            isMoving,
            isClay,
            logoUrl,
            deviceId: selectedDeviceId,
            zoom,
            animationType,
            mediaUrl,
            mediaType,
            textLayers
        });

        if (result.success) {
            toast.success("Project synced to vault");
        } else {
            toast.error(result.error || "Failed to save project");
        }
    }, [id, projectName, deviceType, mockupColor, bgColor, isMoving, zoom, animationType, mediaUrl, mediaType, textLayers, isClay, logoUrl, selectedDeviceId]);

    const handleGenerate = useCallback(() => {
        setIsExporting(true);

        // Simulating render delay
        setTimeout(() => {
            const canvas = document.querySelector('canvas');
            if (canvas) {
                const url = canvas.toDataURL('image/png', 1.0);
                const link = document.createElement('a');
                link.download = `${projectName.toLowerCase().replace(/\s+/g, '-')}-mockup.png`;
                link.href = url;
                link.click();
                toast.success("Mockup exported successfully");
            }
            setIsExporting(false);
        }, 3000);
    }, [projectName]);


    // DB Persistence integrated
    // Load persistent media

    useEffect(() => {
        if (!id) return;

        const loadMedia = async () => {
            try {
                const record = await getMedia(id);
                if (record && record.file) {
                    console.log('[Editor] Restoring media from local DB:', record.name);
                    const url = URL.createObjectURL(record.file);
                    setMediaUrl(url);
                    setMediaType(record.type);

                    // Cleanup on unmount/change
                    return () => URL.revokeObjectURL(url);
                }
            } catch (e) {
                console.error("Failed to load media from DB:", e);
            }
        };

        loadMedia();
    }, [id]);

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (file) {
            // 1. Optimistic UI update
            const objectUrl = URL.createObjectURL(file);
            setMediaUrl(objectUrl);
            const type = file.type.startsWith('video') ? 'video' : 'image';
            setMediaType(type);

            // 2. Persist to IndexDB (Async)
            if (id) {
                toast.promise(
                    saveMedia(id, file, type, file.name),
                    {
                        loading: 'Saving high-res asset to local vault...',
                        success: 'Asset secured in browser storage',
                        error: 'Failed to save asset locally'
                    }
                );
            }
        }
    }, [id]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'image/*': ['.jpeg', '.jpg', '.png', '.webp'],
            'video/*': ['.mp4', '.webm', '.mov']
        },
        maxSize: 200 * 1024 * 1024, // 200MB limit to be safe
        multiple: false,
        onDropRejected: (err) => {
            toast.error("File rejected: " + err[0].errors[0].message);
        }
    });

    const addTextLayer = useCallback((presetFont?: string) => {
        const newLayer: TextLayer = {
            id: Math.random().toString(36).substr(2, 9),
            text: "Double Click to Edit",
            font: presetFont || PRO_FONTS[0].url,
            fontSize: 0.8,
            color: uiTheme === 'dark' ? "#ffffff" : "#000000",
            position: [0, 2, 0]
        };
        setTextLayers(prev => [...prev, newLayer]);
        setActiveTextId(newLayer.id);
        setActiveTab("text");
    }, [textLayers, uiTheme]);

    const updateTextLayer = useCallback((id: string, updates: Partial<TextLayer>) => {
        setTextLayers(layers => layers.map(l => l.id === id ? { ...l, ...updates } : l));
        // Auto-activate when interacting in 3D
        setActiveTextId(id);
    }, []);

    const removeTextLayer = useCallback((id: string) => {
        setTextLayers(layers => layers.filter(l => l.id !== id));
        setActiveTextId(prev => prev === id ? null : prev);
    }, []);

    const activeText = textLayers.find(l => l.id === activeTextId);

    return (
        <TooltipProvider>
            <div className={cn(
                "flex h-screen w-full overflow-hidden relative font-['Outfit'] transition-all duration-700 premium-cursor-area",
                uiTheme === 'dark' ? "bg-[#050505] text-white" : "bg-[#f4f7f6] text-[#1a1c1e]"
            )}>
                {/* Subtle Background Mesh */}
                <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                    <div className={cn(
                        "absolute top-[-10%] left-[-10%] w-[40%] h-[40%] blur-[120px] rounded-full transition-opacity duration-1000",
                        uiTheme === 'dark' ? "bg-blue-600/10 opacity-100" : "bg-blue-400/10 opacity-50"
                    )} />
                    <div className={cn(
                        "absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] blur-[120px] rounded-full transition-opacity duration-1000",
                        uiTheme === 'dark' ? "bg-indigo-600/10 opacity-100" : "bg-indigo-400/10 opacity-50"
                    )} />
                    <div className={cn(
                        "absolute inset-0 bg-[size:50px_50px] transition-opacity duration-1000",
                        uiTheme === 'dark'
                            ? "bg-[linear-gradient(rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.01)_1px,transparent_1px)]"
                            : "bg-[linear-gradient(rgba(0,0,0,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.015)_1px,transparent_1px)]"
                    )} />
                </div>

                {/* Top Navigation */}
                <header className={cn(
                    "absolute top-0 left-0 right-0 h-16 border-b z-40 flex items-center justify-between px-6 backdrop-blur-2xl transition-all duration-300",
                    uiTheme === 'dark' ? "border-white/5 bg-black/50" : "border-black/5 bg-white/70 shadow-sm"
                )}>
                    <div className="flex items-center gap-6">
                        <div
                            className="flex items-center gap-3 group cursor-pointer"
                            onClick={() => navigate('/')}
                        >
                            <div className={cn(
                                "h-11 w-11 rounded-2xl flex items-center justify-center transition-all group-hover:rotate-12 group-hover:scale-110 shadow-2xl shadow-blue-500/10",
                                uiTheme === 'dark' ? "bg-white text-black" : "bg-black text-white"
                            )}>
                                <Box className="h-6 w-6" />
                            </div>
                            <div className="flex flex-col">
                                <Input
                                    value={projectName}
                                    onChange={(e) => setProjectName(e.target.value)}
                                    className="h-6 bg-transparent border-none p-0 focus-visible:ring-0 font-bold text-base leading-tight text-current w-48"
                                    id="project-name-input"
                                />
                                <span className="text-[10px] opacity-40 font-black uppercase tracking-[0.2em]">NextGen Editor • Local Vault</span>
                            </div>
                        </div>

                        <Separator orientation="vertical" className={cn("h-6 mx-2", uiTheme === 'dark' ? "bg-white/10" : "bg-black/10")} />

                        <div className="flex items-center gap-4 text-xs font-black uppercase tracking-widest">
                            <div className={cn(
                                "flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all shadow-sm cursor-pointer hover:bg-current/5",
                                uiTheme === 'dark' ? "bg-white/5 border-white/5 text-white/40" : "bg-black/5 border-black/5 text-black/40"
                            )} onClick={handleSave} id="save-project-btn">
                                <Save className="h-3 w-3" />
                                <span>Commit to Vault</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className={cn(
                            "flex items-center rounded-xl p-1 border transition-all",
                            uiTheme === 'dark' ? "bg-black/40 border-white/10" : "bg-white/40 border-black/10 shadow-sm"
                        )}>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-lg"
                                onClick={() => setUiTheme(uiTheme === 'dark' ? 'light' : 'dark')}
                            >
                                {uiTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4 text-black" />}
                            </Button>
                        </div>

                        <Separator orientation="vertical" className={cn("h-6 mx-1 opacity-20", uiTheme === 'dark' ? "bg-white" : "bg-black")} />

                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" className={cn(
                                "h-9 px-4 text-xs gap-2 bg-transparent font-bold border-2 transition-all hover:scale-105 active:scale-95",
                                uiTheme === 'dark' ? "border-white/10 hover:bg-white/5 text-white" : "border-black/10 hover:bg-black/5 text-black"
                            )}>
                                <Share2 className="h-4 w-4" />
                                Share
                            </Button>
                            <Button
                                size="sm"
                                className={cn(
                                    "h-9 px-6 text-xs gap-2 font-black transition-all active:scale-95 shadow-lg",
                                    uiTheme === 'dark' ? "bg-white text-black hover:bg-white/90" : "bg-black text-white hover:bg-black/90"
                                )}
                                onClick={handleGenerate}
                            >
                                <Download className="h-4 w-4" />
                                Generate
                            </Button>
                        </div>
                    </div>
                </header>

                {/* Sidebar Controls */}
                <aside
                    className={cn(
                        "absolute left-6 top-24 bottom-32 w-[380px] z-30 flex flex-col pointer-events-none transition-all duration-500",
                        sidebarOpen ? "translate-x-0 opacity-100" : "-translate-x-5 opacity-0"
                    )}
                >
                    <div className={cn(
                        "flex-1 border rounded-[32px] shadow-2xl overflow-hidden flex flex-col pointer-events-auto backdrop-blur-3xl transition-all duration-500",
                        uiTheme === 'dark' ? "bg-[#0a0a0a]/90 border-white/10" : "bg-white/95 border-black/5 shadow-black/5"
                    )}>
                        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex flex-col h-full">
                            <div className={cn("p-6 border-b", uiTheme === 'dark' ? "border-white/5" : "border-black/5")}>
                                <TabsList className={cn(
                                    "p-1 gap-1 w-full h-12 transition-all rounded-2xl",
                                    uiTheme === 'dark' ? "bg-white/5 border border-white/10" : "bg-black/5 border border-black/10"
                                )}>
                                    <TabsTrigger value="device" className="flex-1 text-[11px] uppercase font-black tracking-widest py-2 rounded-xl transition-all">Devices</TabsTrigger>
                                    <TabsTrigger value="text" className="flex-1 text-[11px] uppercase font-black tracking-widest py-2 rounded-xl transition-all text-blue-500">Elements</TabsTrigger>
                                    <TabsTrigger value="scene" className="flex-1 text-[11px] uppercase font-black tracking-widest py-2 rounded-xl transition-all">Lens</TabsTrigger>
                                </TabsList>
                            </div>

                            <ScrollArea className="flex-1">
                                <div className="p-8 space-y-10">
                                    <TabsContent value="device" className="m-0 space-y-10 animate-in fade-in duration-500">
                                        <section className="space-y-8">
                                            <label className="text-[10px] uppercase font-black opacity-30 tracking-[0.3em] flex items-center gap-2">
                                                <Box className="h-3.5 w-3.5" /> Device Library
                                            </label>

                                            {/* Organize iPhones by Generation */}
                                            {['17', '16', '15', '14', '13', '12', '11', 'X'].map((gen) => {
                                                const genMockups = DEVICE_REGISTRY.filter(m =>
                                                    m.type === 'phone' && (m.id.includes(`-${gen}`) || (gen === 'X' && m.id.includes('-x')) || (gen === 'X' && m.id.includes('-xr')) || (gen === 'X' && m.id.includes('-xs')))
                                                );
                                                if (genMockups.length === 0) return null;

                                                return (
                                                    <div key={gen} className="space-y-4">
                                                        <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 ml-1">
                                                            iPhone {gen === 'X' ? 'X Series' : `${gen} Series`}
                                                        </h4>
                                                        <div className="grid grid-cols-2 gap-3">
                                                            {genMockups.map((mockup) => (
                                                                <button
                                                                    key={mockup.id}
                                                                    onClick={() => {
                                                                        setDeviceType(mockup.type as any);
                                                                        setSelectedDeviceId(mockup.id);
                                                                    }}
                                                                    className={cn(
                                                                        "relative group p-4 rounded-2xl border transition-all text-left flex flex-col items-center justify-center gap-3 aspect-square hover:scale-[1.03] active:scale-95",
                                                                        selectedDeviceId === mockup.id
                                                                            ? "bg-blue-600/10 border-blue-500/50 shadow-[0_0_30px_rgba(59,130,246,0.1)]"
                                                                            : (uiTheme === 'dark' ? "bg-white/5 border-white/5 hover:bg-white/[0.08]" : "bg-black/[0.01] border-black/5 hover:bg-black/[0.03]")
                                                                    )}
                                                                >
                                                                    <div className="text-3xl group-hover:scale-110 transition-transform duration-700">{mockup.image}</div>
                                                                    <div className="text-[9px] font-black uppercase tracking-tight opacity-80 text-center leading-tight">{mockup.name}</div>
                                                                    {selectedDeviceId === mockup.id && (
                                                                        <div className="absolute top-3 right-3 h-1.5 w-1.5 rounded-full bg-blue-500 shadow-[0_0_10px_#3b82f6]" />
                                                                    )}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            })}

                                            {/* Other Devices */}
                                            <div className="space-y-4 pt-4 border-t border-current/10">
                                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 ml-1">Other Hardware</h4>
                                                <div className="grid grid-cols-2 gap-3">
                                                    {DEVICE_REGISTRY.filter(m => m.type !== 'phone').map((mockup) => (
                                                        <button
                                                            key={mockup.id}
                                                            onClick={() => {
                                                                setDeviceType(mockup.type as any);
                                                                setSelectedDeviceId(mockup.id);
                                                            }}
                                                            className={cn(
                                                                "relative group p-4 rounded-2xl border transition-all text-left flex flex-col items-center justify-center gap-3 aspect-square hover:scale-[1.03] active:scale-95",
                                                                selectedDeviceId === mockup.id
                                                                    ? "bg-blue-600/10 border-blue-500/50 shadow-[0_0_30px_rgba(59,130,246,0.1)]"
                                                                    : (uiTheme === 'dark' ? "bg-white/5 border-white/5 hover:bg-white/[0.08]" : "bg-black/[0.01] border-black/5 hover:bg-black/[0.03]")
                                                            )}
                                                        >
                                                            <div className="text-3xl group-hover:scale-110 transition-transform duration-700">{mockup.image}</div>
                                                            <div className="text-[9px] font-black uppercase tracking-tight opacity-80 text-center leading-tight">{mockup.name}</div>
                                                            {selectedDeviceId === mockup.id && (
                                                                <div className="absolute top-3 right-3 h-1.5 w-1.5 rounded-full bg-blue-500 shadow-[0_0_10px_#3b82f6]" />
                                                            )}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </section>

                                        <section className="space-y-5 pt-8 border-t border-current/10">
                                            <label className="text-[10px] uppercase font-black opacity-30 tracking-[0.3em] flex items-center gap-2">
                                                <Palette className="h-3.5 w-3.5" /> Colorway
                                            </label>
                                            <div className="flex flex-wrap gap-4">
                                                {['#1D1D1F', '#F5F5F7', '#3B3B3B', '#1E3A8A', '#ef4444', '#10b981'].map((c) => (
                                                    <button
                                                        key={c}
                                                        onClick={() => setMockupColor(c)}
                                                        className={cn(
                                                            "h-12 w-12 rounded-2xl border-2 transition-all active:scale-90 hover:scale-110",
                                                            mockupColor === c ? "border-blue-500 ring-4 ring-blue-500/20 scale-110 shadow-lg" : "border-transparent"
                                                        )}
                                                        style={{ backgroundColor: c }}
                                                    />
                                                ))}
                                            </div>
                                        </section>

                                        <section className="space-y-5 pt-8 border-t border-current/10">
                                            <div className="flex items-center justify-between">
                                                <div className="space-y-1">
                                                    <label className="text-[10px] uppercase font-black opacity-30 tracking-[0.3em] flex items-center gap-2">
                                                        <Sparkles className="h-3.5 w-3.5 text-blue-500 animate-pulse" /> Material Style
                                                    </label>
                                                    <p className="text-[9px] opacity-40 font-bold uppercase tracking-wider italic">Switch to minimalist Clay style</p>
                                                </div>
                                                <Switch
                                                    checked={isClay}
                                                    onCheckedChange={setIsClay}
                                                    className="data-[state=checked]:bg-blue-600"
                                                />
                                            </div>
                                        </section>

                                        <section className="space-y-6 pt-8 border-t border-current/10">
                                            <label className="text-[10px] uppercase font-black opacity-30 tracking-[0.3em] flex items-center gap-2">
                                                <ImageIcon className="h-3.5 w-3.5" /> Media Layer
                                            </label>
                                            <div
                                                {...getRootProps()}
                                                className={cn(
                                                    "group relative h-48 border-2 border-dashed rounded-[32px] flex flex-col items-center justify-center text-center transition-all cursor-pointer overflow-hidden",
                                                    isDragActive ? "border-blue-500 bg-blue-500/10" : "border-current/10 hover:border-current/30 hover:bg-current/[0.02]"
                                                )}
                                            >
                                                <input {...getInputProps()} />
                                                <div className="bg-current/5 p-4 rounded-full mb-4">
                                                    <Upload className="h-6 w-6 opacity-40 group-hover:opacity-100 transition-opacity" />
                                                </div>
                                                <span className="text-xs font-black uppercase tracking-widest opacity-80 italic">Drop Design Here</span>
                                                <span className="text-[9px] font-black uppercase opacity-30 mt-3 tracking-[0.2em]">Images & Videos</span>
                                            </div>

                                            {/* Media Presets */}
                                            <div className="space-y-4">
                                                <div className="flex justify-between items-center">
                                                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 ml-1">Sample Templates</h4>
                                                    <Badge variant="outline" className="text-[8px] font-black uppercase border-blue-500/20 text-blue-500">Fast Preview</Badge>
                                                </div>
                                                <div className="grid grid-cols-5 gap-2">
                                                    {MEDIA_PRESETS.map((p) => (
                                                        <button
                                                            key={p.id}
                                                            onClick={() => {
                                                                setMediaUrl(p.url);
                                                                setMediaType(p.type as any);
                                                            }}
                                                            className={cn(
                                                                "h-12 w-full rounded-xl border transition-all overflow-hidden relative group",
                                                                mediaUrl === p.url ? "border-blue-500 ring-2 ring-blue-500/20" : "border-current/10 hover:border-current/30"
                                                            )}
                                                        >
                                                            {p.type === 'image' ? (
                                                                <img src={p.url} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" alt="" />
                                                            ) : (
                                                                <div className="w-full h-full bg-indigo-500/10 flex items-center justify-center">
                                                                    <Play className="h-4 w-4 opacity-40" />
                                                                </div>
                                                            )}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            {mediaUrl && (
                                                <div className="flex items-center justify-between p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 shadow-sm transition-all duration-300">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                                                        <span className="text-[11px] font-bold opacity-60">Media Upload Active</span>
                                                    </div>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:bg-red-500/10" onClick={() => setMediaUrl(undefined)}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            )}

                                            {/* Logo Overlay Upload */}
                                            <div className="space-y-4 pt-4 border-t border-current/10">
                                                <label className="text-[10px] uppercase font-black opacity-30 tracking-[0.3em] flex items-center gap-2">
                                                    <Zap className="h-3.5 w-3.5" /> Brand Logo
                                                </label>
                                                <div className="flex items-center gap-4">
                                                    <Button
                                                        variant="outline"
                                                        className="h-14 flex-1 rounded-2xl border-2 border-dashed border-current/10 hover:border-blue-500/50 hover:bg-blue-500/5 transition-all text-[10px] font-black uppercase tracking-widest relative"
                                                    >
                                                        <input
                                                            type="file"
                                                            className="absolute inset-0 opacity-0 cursor-pointer"
                                                            onChange={(e) => {
                                                                const file = e.target.files?.[0];
                                                                if (file) setLogoUrl(URL.createObjectURL(file));
                                                            }}
                                                            accept="image/*"
                                                        />
                                                        {logoUrl ? "Update Logo" : "Project Logo"}
                                                    </Button>
                                                    {logoUrl && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-14 w-14 rounded-2xl text-red-500 hover:bg-red-500/10"
                                                            onClick={() => setLogoUrl(undefined)}
                                                        >
                                                            <Trash2 className="h-5 w-5" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        </section>
                                    </TabsContent>

                                    <TabsContent value="text" className="m-0 space-y-8 animate-in fade-in duration-500">
                                        <section className="space-y-6">
                                            <div className="flex items-center justify-between">
                                                <label className="text-[10px] uppercase font-black opacity-30 tracking-[0.3em]">Overlays</label>
                                                <Button size="sm" onClick={() => addTextLayer()} className="h-8 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest bg-blue-600 hover:bg-blue-700 text-white gap-2 shadow-lg active:scale-95">
                                                    <Plus className="h-3.5 w-3.5" /> New Text
                                                </Button>
                                            </div>

                                            <div className="space-y-4">
                                                {textLayers.length === 0 ? (
                                                    <div className="p-12 text-center border-2 border-dashed border-current/5 rounded-[32px] opacity-20">
                                                        <Type className="h-10 w-10 mx-auto mb-4" />
                                                        <p className="text-[10px] font-black uppercase tracking-[0.3em]">Empty Workspace</p>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-3">
                                                        {textLayers.map(l => (
                                                            <div
                                                                key={l.id}
                                                                onClick={() => setActiveTextId(l.id)}
                                                                className={cn(
                                                                    "p-4 rounded-2xl border transition-all cursor-pointer flex justify-between items-center",
                                                                    activeTextId === l.id ? "bg-blue-600/10 border-blue-600/30" : "bg-current/[0.02] border-current/5 hover:bg-current/5"
                                                                )}
                                                            >
                                                                <div className="flex items-center gap-3">
                                                                    <div className="h-8 w-8 rounded-lg bg-current/5 flex items-center justify-center font-black">T</div>
                                                                    <span className="text-xs font-bold truncate max-w-[180px]">{l.text}</span>
                                                                </div>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:bg-red-500/10" onClick={(e) => { e.stopPropagation(); removeTextLayer(l.id); }}>
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {activeText && (
                                                <div className="pt-8 border-t border-current/10 space-y-8 animate-in slide-in-from-top-4 duration-500">
                                                    <section className="space-y-3">
                                                        <label className="text-[10px] uppercase font-black opacity-30 tracking-widest pl-1">Modify Text</label>
                                                        <Input
                                                            value={activeText.text}
                                                            onChange={(e) => updateTextLayer(activeText.id, { text: e.target.value })}
                                                            className="rounded-2xl border-current/10 bg-current/5 h-12 px-5 font-bold shadow-inner focus:ring-2 focus:ring-blue-500"
                                                        />
                                                    </section>
                                                    <section className="space-y-4">
                                                        <div className="flex justify-between text-[11px] font-black uppercase tracking-widest opacity-30 pl-1">
                                                            <label>Size</label>
                                                            <span>{activeText.fontSize}</span>
                                                        </div>
                                                        <Slider
                                                            min={0.1} max={2} step={0.1}
                                                            value={[activeText.fontSize]}
                                                            onValueChange={([val]) => updateTextLayer(activeText.id, { fontSize: val })}
                                                        />
                                                    </section>
                                                    <section className="space-y-4">
                                                        <label className="text-[10px] uppercase font-black opacity-30 tracking-widest pl-1">Typography</label>
                                                        <div className="grid grid-cols-2 gap-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                                                            {PRO_FONTS.map(font => (
                                                                <button
                                                                    key={font.name}
                                                                    onClick={() => updateTextLayer(activeText.id, { font: font.url })}
                                                                    className={cn(
                                                                        "p-3 rounded-xl border transition-all text-left group",
                                                                        activeText.font === font.url
                                                                            ? "bg-blue-600 border-blue-500 text-white"
                                                                            : "bg-current/[0.03] border-current/5 hover:bg-current/[0.06]"
                                                                    )}
                                                                >
                                                                    <span className="text-[10px] font-bold block">{font.name}</span>
                                                                    <span className="text-[9px] opacity-40 truncate block uppercase tracking-tighter">Preview Text</span>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </section>

                                                    <section className="space-y-4">
                                                        <label className="text-[10px] uppercase font-black opacity-30 tracking-widest pl-1">Material Color</label>
                                                        <div className="flex flex-wrap gap-2.5 pr-2">
                                                            {['#ffffff', '#000000', '#3b82f6', '#ef4444', '#10b981', '#fbbf24', '#a855f7', '#0ea5e9'].map(c => (
                                                                <button
                                                                    key={c}
                                                                    onClick={() => updateTextLayer(activeText.id, { color: c })}
                                                                    className={cn(
                                                                        "h-8 w-8 rounded-lg border-2 transition-all shadow-sm",
                                                                        activeText.color === c ? "border-blue-500 scale-110 shadow-md" : "border-transparent hover:scale-105"
                                                                    )}
                                                                    style={{ backgroundColor: c }}
                                                                />
                                                            ))}
                                                        </div>
                                                    </section>
                                                </div>
                                            )}
                                        </section>
                                    </TabsContent>

                                    <TabsContent value="scene" className="m-0 space-y-12 animate-in fade-in duration-500">
                                        <section className="space-y-10">
                                            <label className="text-[10px] uppercase font-black opacity-30 tracking-[0.3em]">Cinematics</label>

                                            <div className="space-y-6">
                                                <div className="flex justify-between items-center pl-1 font-black uppercase tracking-widest opacity-60 italic text-[11px]">
                                                    <label>Z-Depth (Zoom)</label>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-6 w-6 rounded-md hover:bg-current/10"
                                                            onClick={() => setZoom(Math.max(4, zoom - 0.5))}
                                                        >
                                                            <Minus className="h-3 w-3" />
                                                        </Button>
                                                        <span className="text-[10px] bg-current/5 px-3 py-1 rounded-full font-mono">{zoom.toFixed(1)}m</span>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-6 w-6 rounded-md hover:bg-current/10"
                                                            onClick={() => setZoom(Math.min(12, zoom + 0.5))}
                                                        >
                                                            <Plus className="h-3 w-3" />
                                                        </Button>
                                                    </div>
                                                </div>
                                                <Slider value={[zoom]} min={4} max={12} step={0.1} onValueChange={([val]) => setZoom(val)} className="py-2" />
                                            </div>

                                            <div className="space-y-5 pt-8 border-t border-current/10">
                                                <div className="flex items-center justify-between group cursor-pointer" onClick={() => setIsMoving(!isMoving)}>
                                                    <span className="text-[11px] font-black uppercase tracking-widest opacity-60 flex items-center gap-2">
                                                        Auto-Motion
                                                    </span>
                                                    <Switch checked={isMoving} onCheckedChange={setIsMoving} />
                                                </div>
                                            </div>

                                            <div className="space-y-6">
                                                <label className="text-[10px] uppercase font-black opacity-30 tracking-widest pl-1">Motion Presets</label>
                                                <div className="grid grid-cols-2 gap-3">
                                                    {ANIMATION_REGISTRY.map((preset) => (
                                                        <button
                                                            key={preset.id}
                                                            onClick={() => setAnimationType(preset.id)}
                                                            className={cn(
                                                                "flex items-center gap-3 p-4 rounded-2xl border transition-all text-left group",
                                                                animationType === preset.id
                                                                    ? "bg-blue-600 text-white shadow-xl shadow-blue-600/20 border-blue-500"
                                                                    : "bg-current/[0.03] border-current/5 hover:bg-current/[0.06] hover:scale-[1.03]"
                                                            )}
                                                        >
                                                            <preset.icon className={cn("h-4 w-4 transition-transform group-hover:rotate-12", animationType === preset.id && "animate-pulse")} />
                                                            <span className="text-[10px] font-black uppercase tracking-tighter truncate">{preset.name}</span>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="space-y-5 pt-8 border-t border-current/10">
                                                <label className="text-[10px] uppercase font-black opacity-30 tracking-widest pl-1">Environments ({ENV_COLORS.length})</label>
                                                <div className="grid grid-cols-6 gap-2 pr-2">
                                                    {ENV_COLORS.map((c) => (
                                                        <button
                                                            key={c}
                                                            onClick={() => setBgColor(c)}
                                                            className={cn(
                                                                "h-9 w-full rounded-xl border transition-all shadow-lg active:scale-90",
                                                                bgColor === c ? "ring-2 ring-current scale-110 shadow-xl" : "hover:scale-110 opacity-80 hover:opacity-100"
                                                            )}
                                                            style={{ backgroundColor: c }}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        </section>
                                    </TabsContent>
                                </div>
                            </ScrollArea>
                        </Tabs>
                    </div>
                </aside>

                {/* Sidebar Toggle */}
                < div className="absolute left-0 top-1/2 -translate-y-1/2 z-50 flex items-center" >
                    <Button
                        variant="ghost"
                        size="icon"
                        className={cn(
                            "h-40 w-14 rounded-r-[48px] border-l-0 border-2 shadow-[30px_0_60px_rgba(0,0,0,0.2)] transition-all hover:w-16 group active:scale-90 flex items-center justify-center",
                            uiTheme === 'dark'
                                ? "bg-white text-black hover:bg-white/90 border-white/20"
                                : "bg-black text-white hover:bg-black/90 border-black/20"
                        )}
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        id="sidebar-toggle-btn"
                    >
                        {sidebarOpen ? (
                            <ChevronLeft className="h-8 w-8 transition-transform group-hover:-translate-x-1" />
                        ) : (
                            <ChevronRight className="h-8 w-8 transition-transform group-hover:translate-x-1" />
                        )}
                    </Button>
                </div >

                {/* Main Canvas Area */}
                < main className="flex-1 relative bg-transparent overflow-hidden" >
                    <Scene
                        deviceType={deviceType}
                        mockupColor={mockupColor}
                        backgroundColor={bgColor}
                        isMoving={isMoving}
                        rotation={rotation}
                        zoom={zoom}
                        animationType={animationType}
                        mediaUrl={mediaUrl}
                        mediaType={mediaType}
                        isClay={isClay}
                        logoUrl={logoUrl}
                        textLayers={textLayers}
                        activeTextId={activeTextId}
                        onUpdateTextLayer={updateTextLayer}
                        deviceId={selectedDeviceId}
                    />



                    {/* Quick Search */}
                    <div className="absolute top-24 right-8 z-30 flex items-center gap-3">
                        <div className={cn(
                            "h-12 w-12 rounded-2xl border backdrop-blur-xl flex items-center justify-center transition-all cursor-pointer shadow-xl",
                            uiTheme === 'dark' ? "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20" : "bg-black/5 border-black/5 hover:bg-black/10 hover:border-black/10"
                        )}>
                            <Search className="h-5 w-5 opacity-40" />
                        </div>
                    </div>

                    {/* Gizmos */}
                    <div className="absolute bottom-10 right-8 z-30 flex flex-col gap-4">
                        {[
                            {
                                icon: Plus,
                                label: 'Zoom In',
                                action: () => setZoom(Math.max(4, zoom - 1))
                            },
                            {
                                icon: Minus,
                                label: 'Zoom Out',
                                action: () => setZoom(Math.min(12, zoom + 1))
                            },
                            {
                                icon: RotateCcw,
                                label: 'Recalibrate',
                                action: () => {
                                    setZoom(8);
                                    setIsMoving(false);
                                    setAnimationType('none');
                                }
                            },
                            {
                                icon: RefreshCw,
                                label: '360 View',
                                action: () => {
                                    setAnimationType('spin');
                                    setIsMoving(true);
                                }
                            },
                            {
                                icon: Maximize,
                                label: 'Theater Mode',
                                action: () => setSidebarOpen(!sidebarOpen)
                            }
                        ].map((gizmo) => (
                            <Tooltip key={gizmo.label}>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        onClick={gizmo.action}
                                        className={cn(
                                            "h-14 w-14 rounded-[22px] border-2 backdrop-blur-3xl transition-all shadow-2xl hover:scale-110 active:scale-95 group",
                                            uiTheme === 'dark' ? "bg-black/60 border-white/5 hover:border-white/20 shadow-black" : "bg-white/90 border-black/5 hover:border-black/20 text-black shadow-black/5"
                                        )}
                                    >
                                        <gizmo.icon className="h-6 w-6 transition-transform group-hover:rotate-6 group-active:scale-90" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="left" className="bg-current text-current-foreground font-black uppercase text-[10px] tracking-widest px-4 py-2 rounded-xl mb-1 shadow-22xl">{gizmo.label}</TooltipContent>
                            </Tooltip>
                        ))}
                    </div>

                    {/* GPU Neural Engine Speed Indicator */}
                    <div className="absolute bottom-10 left-10 z-30 flex items-center gap-4">
                        <div className={cn(
                            "px-4 py-2 rounded-2xl border backdrop-blur-3xl flex items-center gap-3 shadow-2xl",
                            uiTheme === 'dark' ? "bg-white/5 border-white/5" : "bg-black/5 border-black/5"
                        )}>
                            <div className="flex gap-1">
                                <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                                <div className="h-1.5 w-1.5 rounded-full bg-green-500/40" />
                                <div className="h-1.5 w-1.5 rounded-full bg-green-500/20" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40">Neural GPU Engine: Active • Zero Latency Mode</span>
                        </div>
                    </div>
                </main >

                <AnimatePresence>
                    {isExporting && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/98 backdrop-blur-[120px] px-8"
                        >
                            <div className="max-w-xl w-full p-16 text-center space-y-20 relative">
                                <div className="relative group mx-auto w-fit">
                                    <motion.div
                                        initial={{ scale: 0.9, y: 20 }}
                                        animate={{ scale: 1, y: 0 }}
                                        className="h-56 w-56 rounded-[64px] border border-white/20 bg-gradient-to-tr from-white/10 via-transparent to-transparent flex items-center justify-center relative shadow-[0_0_120px_rgba(255,255,255,0.05)]"
                                    >
                                        <Zap className="h-20 w-20 text-white animate-pulse" />
                                    </motion.div>
                                    <Badge className="absolute -top-4 -right-4 h-16 w-16 rounded-full bg-blue-600 border-[6px] border-black text-xs font-black shadow-2xl flex items-center justify-center">8K+</Badge>
                                </div>

                                <div className="space-y-6">
                                    <h2 className="text-6xl font-black uppercase tracking-tighter italic text-white flex flex-col leading-[0.8]">
                                        <span>Exporting</span>
                                        <span className="text-blue-500 mt-2">Neural Asset</span>
                                    </h2>
                                    <p className="text-white/20 text-[11px] font-black uppercase tracking-[0.6em] mt-6 block pl-4">Neural Render v4.5 • Spatial Geometry HDR • ProRes Raw</p>
                                </div>

                                <div className="space-y-12">
                                    <div className="space-y-5">
                                        <div className="h-2.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 relative p-0.5">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: "91%" }}
                                                className="h-full bg-gradient-to-r from-blue-700 via-indigo-500 to-white shadow-[0_0_40px_rgba(79,70,229,0.7)] rounded-full"
                                            />
                                        </div>
                                        <div className="flex justify-between text-[11px] font-black uppercase tracking-widest opacity-30 px-2 italic">
                                            <span>Finalizing Raytracing...</span>
                                            <span>91%</span>
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center bg-white/[0.04] p-8 rounded-[40px] border border-white/10 shadow-3xl">
                                        <div className="text-left space-y-1.5 flex-1">
                                            <span className="block text-[10px] uppercase font-black text-white/10 tracking-[0.3em]">Latency 4ms</span>
                                            <span className="text-[14px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-3">
                                                <div className="h-3 w-3 rounded-full bg-blue-500 animate-ping shadow-[0_0_15px_#3b82f6]" />
                                                Baking Global Illumination
                                            </span>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            className="h-14 rounded-3xl px-10 text-[11px] font-black uppercase tracking-[0.3em] text-white/20 hover:text-white hover:bg-white/5 transition-all"
                                            onClick={() => setIsExporting(false)}
                                        >
                                            Abort
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div >
        </TooltipProvider >
    );
}
