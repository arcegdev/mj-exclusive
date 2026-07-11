"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  User,
  ShoppingBag,
  X,
  Plus,
  Minus,
  CheckCircle,
  ChevronRight,
  MessageCircle,
  Sparkles,
  Info,
  PlusCircle,
  Eye,
  UploadCloud,
  Database,
  Sliders,
  Sparkle,
  XCircle,
  Trash2,
} from "lucide-react";
import supabase from "./config/supabase";
import { signInAdmin } from "./utils/auth";
const INITIAL_PERFUMES: any[] = [];

const FAMILIES = [
  { id: "all", name: "Todos" },
  { id: "floral", name: "Floral" },
  { id: "amaderado", name: "Amaderado" },
  { id: "citrico", name: "Cítrico" },
  { id: "oriental", name: "Oriental" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("store"); // 'store' o 'admin'
  const [perfumes, setPerfumes] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFamily, setSelectedFamily] = useState("all");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; message: string }[]>([]);
  const [isScrolled, setIsScrolled] = useState(false);
  // const [isAdmin, setIsAdmin] = useState(false);
  // const [supabaseAnonKey, setSupabaseAnonKey] = useState('');
  const [isSupabaseConnected, setIsSupabaseConnected] = useState(false);
  const [error, setError] = useState(false);
  const [newPerfume, setNewPerfume] = useState({
    name: "",
    brand: "",
    family: "floral",
    ml: 100,
    price: "",
    badge: "Novedad",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [session, setSession] = useState(false);

  useEffect(() => {
    const savedCart = localStorage.getItem("mj_cart_data_2026");
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error("Error al cargar el carrito", e);
      }
    }

    // const savedPerfumes = localStorage.getItem('mj_perfumes_custom');
    // if (savedPerfumes) {
    //   try {
    //     setPerfumes([...INITIAL_PERFUMES, ...JSON.parse(savedPerfumes)]);
    //   } catch (e) {
    //     console.error('Error al cargar perfumes locales', e);
    //   }
    // }
    const getSession = async () => {
      const {
        data: { session: isLoged },
      } = await supabase.auth.getSession();
      if (isLoged) {
        setSession(true);
        console.log("Usuario autenticado:", isLoged.user);
      } else {
        console.log("No hay usuario autenticado");
      }
    };
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    getSession();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    // setIsSupabaseConnected(!!supabase);
    fetchPerfumesFromSupabase();
  }, []);

  const fetchPerfumesFromSupabase = async () => {
    try {
      const { data, error } = await supabase.from("perfumes").select("*");
 
      // console.log("Datos obtenidos de Supabase:", data);

      if (error) {
        console.error("Error trayendo datos:", error.message);
        showToast("Error al conectar con la base de datos.");
        return;
      }
      if (data && data.length > 0) {
        setPerfumes([...data]);
        showToast(`Cargadas ${data.length} fragancias desde la nube`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const localUrl = URL.createObjectURL(file);
      setImagePreviewUrl(localUrl);
    }
  };

    // Eliminar un perfume de la base de datos o almacenamiento local
  const handleDeletePerfume = async (id: string | number) => {
    console.log("Intentando eliminar perfume con ID:", id);
    if (!id) return;
    try {
      if (session) {
        showToast("Eliminando perfume en Supabase...");
        const { error } = await supabase.from('perfumes').delete().eq('id', id);
        if (error) {
          throw error;
        }
        showToast("¡Perfume eliminado de Supabase!");
        await fetchPerfumesFromSupabase();
      } else {
        // Lógica de respaldo local si no hay sesión Cloud activa
        const localCustoms: any[] = JSON.parse(localStorage.getItem('mj_perfumes_custom') || '[]');
        const updatedLocal = localCustoms.filter((item: any) => item.id !== id);
        localStorage.setItem('mj_perfumes_custom', JSON.stringify(updatedLocal));
        setPerfumes([...INITIAL_PERFUMES, ...updatedLocal]);
        showToast("Eliminado del almacenamiento local");
      }
    } catch (err) {
      console.error(err);
      showToast(`Error al eliminar: ${err}`);
    }
  };

  const handleCreatePerfume = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newPerfume.name || !newPerfume.brand || !newPerfume.price) {
      showToast("Completa los datos obligatorios.");
      return;
    }

    setIsUploading(true);
    let finalImageUrl =
      imagePreviewUrl ||
      "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=500&q=80";

    try {
      if (imageFile) {
        // 1. Subir al Storage Bucket 'image' en la carpeta 'image'
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${Date.now()}_perfume.${fileExt}`;
        const fullPath = `${fileName}`;

        showToast("Subiendo imagen al storage de Supabase...");
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from("images")
          .upload(fullPath, imageFile);
        console.log("uploadData: ", uploadData);
        if (uploadError) {
          throw new Error(`Error en Storage: ${uploadError.message}`);
        }

        // 2. Obtener la URL Pública
        const { data: publicUrlData } = supabase.storage
          .from("images")
          .getPublicUrl(fullPath);

        finalImageUrl = publicUrlData.publicUrl;
      }

      // 3. Guardar metadatos en la tabla 'perfumes'
      const perfumeRecord = {
        name: newPerfume.name,
        brand: newPerfume.brand,
        family: newPerfume.family,
        ml:
          typeof newPerfume.ml === "string"
            ? parseInt(newPerfume.ml, 10)
            : newPerfume.ml,
        price: parseFloat(newPerfume.price),
        img: finalImageUrl,
        badge: newPerfume.badge,
      };

      if (supabase) {
        showToast("Guardando perfume en base de datos...");
        const { error: dbError } = await supabase
          .from("perfumes")
          .insert([perfumeRecord]);
        if (dbError) {
          throw new Error(`Error en Base de Datos: ${dbError.message}`);
        }
        showToast("¡Guardado exitosamente en Supabase!");
      } else {
        // Simulación de respaldo local
        const localCustoms = JSON.parse(
          localStorage.getItem("mj_perfumes_custom") || "[]",
        );
        const updatedLocal = [
          ...localCustoms,
          { ...perfumeRecord, id: `local_${Date.now()}` },
        ];
        localStorage.setItem(
          "mj_perfumes_custom",
          JSON.stringify(updatedLocal),
        );
        showToast("Guardado local (Sin Conexión Cloud)");
      }

      // Recargar lista de perfumes
      if (supabase) {
        await fetchPerfumesFromSupabase();
      } else {
        setPerfumes([
          ...JSON.parse(localStorage.getItem("mj_perfumes_custom") || "[]"),
        ]);
      }

      // Limpiar formulario
      setNewPerfume({
        name: "",
        brand: "",
        family: "floral",
        ml: 100,
        price: "",
        badge: "Novedad",
      });
      setImageFile(null);
      setImagePreviewUrl("");
      setActiveTab("store");
    } catch (error) {
      console.error(error);
      showToast(`Error: ${error}`);
    } finally {
      setIsUploading(false);
    }
  };

  const saveCart = (newCart: any[]) => {
    setCart(newCart);
    localStorage.setItem("mj_cart_data_2026", JSON.stringify(newCart));
  };

  const addToCart = (product: any) => {
    const existing = cart.find((item) => item.id === product.id);
    let updated;
    if (existing) {
      updated = cart.map((item) =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      );
    } else {
      updated = [...cart, { ...product, quantity: 1 }];
    }
    saveCart(updated);
    showToast(`Agregado: ${product.name}`);
  };

  const updateQuantity = (id: string | number, change: number) => {
    const updated = cart
      .map((item) => {
        if (item.id === id) {
          const nextQty = item.quantity + change;
          return nextQty > 0 ? { ...item, quantity: nextQty } : null;
        }
        return item;
      })
      .filter(Boolean);
    saveCart(updated);
  };

  const showToast = (message: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;

    let text =
      "Hola MJ EXCLUSIVE! 👋 Me gustaría realizar un pedido de los siguientes perfumes:\n\n";
    let totalGeneral = 0;

    cart.forEach((item, index) => {
      const subtotal = item.price * item.quantity;
      totalGeneral += subtotal;
      const formattedPriceItem = new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 0,
      }).format(item.price);
      const formattedSubtotal = new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 0,
      }).format(subtotal);

      text += `${index + 1}. *${item.name}* (${item.brand})\n`;
      text += `   - Presentación: ${item.ml} ml\n`;
      text += `   - Cantidad: ${item.quantity} x ${formattedPriceItem}\n`;
      text += `   - Subtotal: ${formattedSubtotal}\n\n`;
    });

    const formattedTotal = new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      minimumFractionDigits: 0,
    }).format(totalGeneral);
    text += `*TOTAL ESTIMADO:* ${formattedTotal}\n\n`;
    text +=
      "Tienen stock disponible para retirar por su local de Leandro N Alem 1580, Monte Grande?";

    const waURL = `https://wa.me/5491135174200?text=${encodeURIComponent(text)}`;
    window.open(waURL, "_blank");
    showToast("Redirigiendo a WhatsApp...");
  };

  const filteredPerfumes = perfumes.filter((p) => {
    const matchesCategory =
      selectedFamily === "all" || p.family === selectedFamily;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.family.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const cartTotal = cart.reduce(
    (acc, curr) => acc + curr.price * curr.quantity,
    0,
  );
  const totalItems = cart.reduce((acc, curr) => acc + curr.quantity, 0);

  const signIn = async (e: any) => {
    const email = e.target.email.value;
    const password = e.target.password.value;
    const result = await signInAdmin(email, password);
    if (result.data) {
      showToast("Sesión iniciada correctamente.");
      setSession(true);
    } else {
      setError(true);
      showToast("Credenciales incorrectas. Intenta nuevamente.");
      setSession(false);
      setError(false);
    }
    // if(result.error) {
    //   console.error("Error al iniciar sesión:", result.error.message);
    // } else {
    //   setSession(true);
    //   showToast("Sesión iniciada correctamente.");
    // }
  };
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Error al cerrar sesión:", error.message);
    } else {
      setSession(false);
      showToast("Sesión cerrada correctamente.");
    }
  };

  return (
    <div className="bg-[#1a0207] text-stone-100 font-sans min-h-screen selection:bg-[#d4af37] selection:text-[#1a0207] overflow-x-hidden">
      {}
      {/* HEADER DE NAVEGACIÓN */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 bg-[#1a0207]/95 backdrop-blur-md border-b border-[#d4af37]/20 transition-all duration-300 ${isScrolled ? "h-16" : "h-20"}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
          {/* Logo y Nombre de Marca */}
          <button
            onClick={() => setActiveTab("store")}
            className="flex items-center gap-3 flex-shrink-0 group text-left focus:outline-none"
          >
            <div className="relative flex items-center justify-center w-10 h-10 sm:w-11 h-11">
              <div className="absolute inset-0 border border-[#d4af37]/40 rotate-45 group-hover:rotate-90 transition-transform duration-700 ease-out"></div>
              <div className="absolute inset-1 border border-[#d4af37]/25 -rotate-45 group-hover:rotate-45 transition-transform duration-1000 ease-out"></div>
              <div className="w-8 h-8 flex items-center justify-center bg-[#1a0207] z-10">
                <span className="font-serif text-sm sm:text-base font-bold text-[#d4af37] tracking-tighter">
                  M<span className="text-[#e5c060] font-light italic">J</span>
                </span>
              </div>
            </div>
            <div className="flex flex-col ml-1">
              <span className="font-serif text-lg sm:text-2xl font-semibold tracking-[0.18em] bg-gradient-to-r from-[#d4af37] via-[#f3e5ab] to-[#d4af37] bg-clip-text text-transparent group-hover:opacity-90 transition-opacity leading-none">
                M J{" "}
                <span className="font-light italic text-stone-200">
                  EXCLUSIVE
                </span>
              </span>
              <span className="text-[7px] uppercase tracking-[0.38em] text-[#d4af37] mt-1.5 font-semibold">
                HAUTE PARFUMERIE
              </span>
            </div>
          </button>

          {/* Barra de búsqueda (Solo en tienda, Desktop & Tablet) */}
          <div className="flex-grow max-w-md mx-4 hidden md:block">
            {activeTab === "store" && (
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-stone-400">
                  <Search size={14} />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar fragancia, marca u ocasión..."
                  className="w-full bg-[#30030d]/50 border border-[#d4af37]/20 rounded-full py-2 pl-10 pr-4 text-xs text-stone-100 placeholder-stone-500 focus:outline-none focus:border-[#d4af37] transition-colors duration-300"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-stone-400 hover:text-[#d4af37]"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Botones de Acción */}
          <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
            {/* Botón rápido Administrador */}
            {session && (
              <button
                onClick={() =>
                  setActiveTab(activeTab === "store" ? "admin" : "store")
                }
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] tracking-wider uppercase font-semibold border transition-all duration-300 ${
                  activeTab === "admin"
                    ? "bg-[#d4af37] text-[#1a0207] border-[#d4af37]"
                    : "border-[#d4af37]/30 text-[#d4af37] hover:bg-[#d4af37]/10"
                }`}
              >
                <Sliders size={12} />
                <span className="hidden sm:inline">
                  {activeTab === "store" ? "Crear Perfume" : "Ir a Tienda"}
                </span>
              </button>
            )}

            {/* Lupa de búsqueda para celulares */}
            {activeTab === "store" && (
              <button
                onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
                className="md:hidden p-2.5 text-stone-300 hover:text-[#d4af37] transition-colors duration-300 focus:outline-none"
                aria-label="Buscar"
              >
                <Search size={20} />
              </button>
            )}

            {/* Perfil de Usuario */}
            <button
              onClick={() => setIsUserModalOpen(true)}
              className="p-2.5 text-stone-300 hover:text-[#d4af37] transition-colors duration-300 focus:outline-none"
              aria-label="Mi Cuenta"
            >
              <User size={20} />
            </button>

            {/* Carrito con Contador Flotante */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2.5 text-stone-300 hover:text-[#d4af37] transition-colors duration-300 focus:outline-none"
              aria-label="Carrito"
            >
              <ShoppingBag size={20} />
              {totalItems > 0 && (
                <span className="absolute top-1 right-1 bg-[#d4af37] text-[#1a0207] text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-bounce">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Buscador Desplegable en Móviles */}
        {activeTab === "store" && (
          <div
            className={`md:hidden bg-[#30030d]/95 border-t border-[#d4af37]/10 px-4 py-3 transition-all duration-300 ${isMobileSearchOpen ? "block" : "hidden"}`}
          >
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-stone-400">
                <Search size={14} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar fragancia, marca..."
                className="w-full bg-[#1a0207]/80 border border-[#d4af37]/20 rounded-full py-2 pl-10 pr-4 text-xs text-stone-100 placeholder-stone-500 focus:outline-none focus:border-[#d4af37] transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-stone-400"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* VISTA DEL CATALOGO / TIENDA */}
      {activeTab === "store" && (
        <>
          {}
          {/* SECCIÓN DEL HERO BANNER */}
          <section className="pt-24 sm:pt-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            {/* <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[#d4af37]/20 shadow-2xl bg-gradient-to-r from-[#30030d] via-[#4a081a] to-[#1a0207] min-h-[260px] sm:min-h-[380px] flex items-center">
              
              <div className="absolute inset-0 bg-[radial-gradient(`circle`_at_top_right,rgba(212,175,53,0.12),transparent_60%)] pointer-events-none"></div>
              <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-[#7d1633]/20 rounded-full blur-3xl pointer-events-none"></div> */}

            {/* Contenido Principal */}
            {/* <div className="relative z-10 px-6 sm:px-12 py-10 max-w-xl text-left">
                <span className="text-[#d4af37] text-[9px] sm:text-[10px] tracking-[0.3em] uppercase font-bold mb-3 flex items-center gap-2">
                  <Sparkles size={11} className="animate-pulse text-[#e5c060]" /> MAISON DE PARFUM
                </span>
                <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-light text-stone-100 tracking-wide leading-[1.1] mb-4">
                  La Alta <br />
                  <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#d4af37] via-[#f3e5ab] to-[#e5c060] italic">
                    Costura
                  </span> <br />
                  del Aroma
                </h1>
                <p className="text-stone-300 text-[11px] sm:text-xs lg:text-sm font-light leading-relaxed mb-6 max-w-md">
                  Descubrí una curaduría íntima de fragancias de autor e importadas en nuestro showroom privado de Monte Grande. Diseños olfativos creados para inmortalizar tu huella.
                </p>
                <a 
                  href="#catalog-grid" 
                  className="inline-block bg-gradient-to-r from-[#d4af37] to-[#e5c060] hover:from-[#e5c060] hover:to-[#d4af37] text-[#1a0207] font-bold px-5 sm:px-6 py-2.5 sm:py-3 rounded-full tracking-widest text-[9px] sm:text-[10px] uppercase transition-all duration-300 shadow-lg shadow-[#d4af37]/20"
                >
                  Explorar Colección
                </a>
              </div> */}

            {/* Imagen Destacada del Perfume Árabe */}
            {/* <div className="absolute right-6 lg:right-12 top-0 bottom-0 w-1/3 hidden lg:flex items-center justify-center">
                <div className="relative w-44 h-64 border border-[#d4af37]/20 rounded-2xl bg-[#1a0207]/60 flex items-center justify-center p-4 shadow-2xl backdrop-blur-sm overflow-hidden">
                  <div className="absolute -inset-1 rounded-2xl bg-gradient-to-t from-[#d4af37]/20 to-transparent blur opacity-30 pointer-events-none"></div>
                  <img 
                    src="722406965_2100015227276976_3135499242031042901_n.jpg" 
                    alt="Fakhar Lattafa" 
                    className="max-h-56 w-full object-contain rounded-xl hover:scale-105 transition-transform duration-500"
                  />
                </div>
              </div>
            </div> */}
          </section>

          {}
          {/* CONTROLES DE FILTROS */}
          <section
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
            id="filters-section"
          >
            <div className="border-b border-[#d4af37]/10 pb-4 sm:pb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-lg sm:text-2xl font-bold text-stone-200 tracking-wide">
                  Colección Exclusiva
                </h2>
                <p className="text-stone-400 text-[9px] sm:text-xs uppercase tracking-widest mt-0.5">
                  Explorá fragancias por familia aromática
                </p>
              </div>

              {/* Categorías */}
              <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 scrollbar-none snap-x -mx-4 px-4 md:mx-0 md:px-0">
                {FAMILIES.map((family) => (
                  <button
                    key={family.id}
                    onClick={() => setSelectedFamily(family.id)}
                    className={`snap-center flex-shrink-0 px-4 py-2 rounded-full text-[9px] sm:text-[10px] uppercase tracking-wider font-semibold border transition-all duration-300 ${
                      selectedFamily === family.id
                        ? "bg-[#d4af37] text-[#1a0207] border-[#d4af37] shadow-md shadow-[#d4af37]/10"
                        : "border-[#d4af37]/20 text-stone-300 hover:border-[#d4af37] hover:text-[#d4af37]"
                    }`}
                  >
                    {family.name}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {}
          {/* GRILLA DE PRODUCTOS */}
          <main
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20"
            id="catalog-grid"
          >
            {filteredPerfumes.length > 0 ? (
              <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
                {filteredPerfumes.map((p) => {
                  const formattedPrice = new Intl.NumberFormat("es-AR", {
                    style: "currency",
                    currency: "ARS",
                    minimumFractionDigits: 0,
                  }).format(p.price);

                  return (
                    <div
                      key={p.id || p.name}
                      className="group bg-[#30030d]/20 border border-[#d4af37]/10 hover:border-[#d4af37]/40 rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-300 flex flex-col justify-between hover:translate-y-[-4px] hover:shadow-[0_8px_24px_rgba(74,8,26,0.3)] animate-fade-in"
                    >
                      {/* Imagen del Producto */}
                      <div className="relative bg-[#1a0207]/40 h-60 sm:h-72 w-full overflow-hidden border-b border-[#d4af37]/5">
                        <span className="absolute top-3 left-3 text-[8px] uppercase tracking-[0.15em] font-semibold bg-[#d4af37]/10 text-[#e5c060] border border-[#d4af37]/20 px-2.5 py-1 rounded-full z-10">
                          {p.badge}
                        </span>
                        <img
                          src={p.img}
                          alt={p.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          onError={(e) => {
                            e.currentTarget.src =
                              "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=500&q=80";
                          }}
                        />
                      </div>

                      {/* Detalles */}
                      <div className="p-4 sm:p-5 flex flex-col justify-between flex-grow">
                        <div>
                          <p className="text-[8px] sm:text-[9px] uppercase tracking-widest text-[#d4af37] font-semibold mb-1">
                            {p.brand}
                          </p>
                          <h3 className="font-serif text-sm sm:text-base font-bold text-stone-100 group-hover:text-[#e5c060] transition-colors duration-200 line-clamp-1">
                            {p.name}
                          </h3>
                          <p className="text-[9px] text-stone-400 font-medium mt-1 uppercase tracking-wider">
                            Presentación: {p.ml} ml
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#d4af37]/5 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] uppercase tracking-wider text-stone-400">
                              Precio
                            </span>
                            <span className="text-[#d4af37] font-bold font-serif text-sm sm:text-base">
                              {formattedPrice}
                            </span>
                          </div>
                          <button
                            onClick={() => addToCart(p)}
                            className="w-full bg-gradient-to-r from-[#d4af37] to-[#e5c060] hover:from-[#e5c060] hover:to-[#d4af37] text-[#1a0207] font-bold py-2.5 rounded-xl text-[9px] sm:text-[10px] uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all duration-300"
                          >
                            Agregar al Carrito
                          </button>
                             {/* Botón de eliminar con forma idéntica pero abajo y en su color rojo de Admin */}
                          {session && (
                            <button 
                              onClick={(e) => {
                                handleDeletePerfume(p.id);
                              }}
                              className="w-full bg-red-950/80 hover:bg-red-900 border border-red-500/30 text-red-400 hover:text-red-300 font-bold py-2.5 rounded-xl text-[9px] sm:text-[10px] uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all duration-300"
                              title="Eliminar Perfume"
                            >
                              <Trash2 size={12} className="animate-pulse" />
                              <span>Eliminar Producto</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16 sm:py-20 bg-[#30030d]/10 border border-[#d4af37]/5 rounded-2xl max-w-md mx-auto px-4">
                <Info className="mx-auto text-[#d4af37]/40 mb-3" size={36} />
                <p className="text-stone-300 text-sm font-serif">
                  No encontramos coincidencias para tu búsqueda.
                </p>
                <p className="text-stone-500 text-[10px] mt-1">
                  Intentá buscando por otra familia de fragancia o marca.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedFamily("all");
                  }}
                  className="mt-5 text-[#d4af37] hover:text-[#e5c060] border-b border-[#d4af37]/50 hover:border-[#d4af37] text-[10px] uppercase tracking-widest pb-0.5 transition-all"
                >
                  Ver Catálogo Completo
                </button>
              </div>
            )}
          </main>
        </>
      )}

      {}
      {/* VISTA DEL CREADOR DE PERFUMES CON SUPABASE (ADMIN) */}
      {activeTab === "admin" && (
        <div className="pt-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-24">
          {/* Header del Admin */}
          <div className="mb-8 border-b border-[#d4af37]/20 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              {/* <span className="text-[#d4af37] text-[10px] tracking-[0.2em] uppercase font-bold flex items-center gap-2 mb-1">
                <Database size={12} /> PANEL DE GESTIÓN CLOUD
              </span> */}
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-stone-100 tracking-wide">
                Crear Nuevo Perfume
              </h2>
              {/* <p className="text-stone-400 text-xs mt-1">
                Sube fragancias directamente a tu bucket{" "}
                <span className="text-[#d4af37] font-semibold">image</span> y
                registra metadatos en Supabase de forma directa.
              </p> */}
            </div>

            {/* <form onSubmit={handleSaveKeys} className="bg-[#30030d]/60 border border-[#d4af37]/20 p-3 rounded-xl flex items-center gap-2 max-w-md w-full">
              <input 
                type="password" 
                placeholder="Ingresar tu Supabase Anon Key..." 
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
                className="bg-[#1a0207] text-xs text-stone-200 border border-[#d4af37]/10 rounded-lg px-3 py-1.5 flex-grow focus:outline-none focus:border-[#d4af37]"
              />
              <button 
                type="submit"
                className="bg-[#d4af37] text-[#1a0207] text-[10px] font-bold uppercase px-3 py-1.5 rounded-lg hover:bg-[#e5c060] transition-colors flex-shrink-0"
              >
                Conectar
              </button>
            </form> */}
          </div>

          {/* Grid de Creación: Formulario (Izquierda) + Vista Previa Real-Time (Derecha) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Formulario de Entrada */}
            <div className="lg:col-span-7 bg-[#30030d]/30 border border-[#d4af37]/10 p-6 sm:p-8 rounded-3xl space-y-6 shadow-xl relative overflow-hidden">
              {/* Indicador de conexión */}
              {/* <div className="flex items-center justify-between border-b border-[#d4af37]/10 pb-4">
                <span className="text-xs text-stone-300 font-medium">
                  Estado de Conexión:
                </span>
                <span
                  className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${
                    isSupabaseConnected
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25"
                      : "bg-amber-500/10 text-amber-400 border border-amber-500/25"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isSupabaseConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`}
                  ></span>
                  {isSupabaseConnected
                    ? "Conectado a Supabase"
                    : "Modo Simulador Local"}
                </span>
              </div> */}

              <form onSubmit={handleCreatePerfume} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Nombre */}
                  <div>
                    <label
                      className="block text-[10px] uppercase tracking-wider text-stone-400 mb-1 font-semibold"
                      htmlFor="pname"
                    >
                      Nombre del Perfume *
                    </label>
                    <input
                      required
                      type="text"
                      id="pname"
                      placeholder="Ej: Fakhar Black"
                      value={newPerfume.name}
                      onChange={(e) =>
                        setNewPerfume({ ...newPerfume, name: e.target.value })
                      }
                      className="w-full bg-[#1a0207]/80 border border-[#d4af37]/10 rounded-xl py-2.5 px-4 text-xs text-stone-100 focus:outline-none focus:border-[#d4af37] transition-colors"
                    />
                  </div>

                  {/* Marca */}
                  <div>
                    <label
                      className="block text-[10px] uppercase tracking-wider text-stone-400 mb-1 font-semibold"
                      htmlFor="pbrand"
                    >
                      Marca / Casa *
                    </label>
                    <input
                      required
                      type="text"
                      id="pbrand"
                      placeholder="Ej: Lattafa, Dior, MJ"
                      value={newPerfume.brand}
                      onChange={(e) =>
                        setNewPerfume({ ...newPerfume, brand: e.target.value })
                      }
                      className="w-full bg-[#1a0207]/80 border border-[#d4af37]/10 rounded-xl py-2.5 px-4 text-xs text-stone-100 focus:outline-none focus:border-[#d4af37] transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Familia Olfativa */}
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-stone-400 mb-1 font-semibold">
                      Familia Aromática
                    </label>
                    <select
                      value={newPerfume.family}
                      onChange={(e) =>
                        setNewPerfume({ ...newPerfume, family: e.target.value })
                      }
                      className="w-full bg-[#1a0207]/80 border border-[#d4af37]/10 rounded-xl py-2.5 px-3 text-xs text-stone-100 focus:outline-none focus:border-[#d4af37] transition-colors"
                    >
                      <option value="floral">Floral</option>
                      <option value="amaderado">Amaderado</option>
                      <option value="citrico">Cítrico</option>
                      <option value="oriental">Oriental</option>
                    </select>
                  </div>

                  {/* Presentación ML */}
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-stone-400 mb-1 font-semibold">
                      Medida (ml)
                    </label>
                    <input
                      type="number"
                      value={newPerfume.ml}
                      onChange={(e) =>
                        setNewPerfume({
                          ...newPerfume,
                          ml: Number(e.target.value),
                        })
                      }
                      className="w-full bg-[#1a0207]/80 border border-[#d4af37]/10 rounded-xl py-2.5 px-4 text-xs text-stone-100 focus:outline-none focus:border-[#d4af37] transition-colors"
                    />
                  </div>

                  {/* Etiqueta / Badge */}
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-stone-400 mb-1 font-semibold">
                      Etiqueta destacada
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: Más Buscado"
                      value={newPerfume.badge}
                      onChange={(e) =>
                        setNewPerfume({ ...newPerfume, badge: e.target.value })
                      }
                      className="w-full bg-[#1a0207]/80 border border-[#d4af37]/10 rounded-xl py-2.5 px-4 text-xs text-stone-100 focus:outline-none focus:border-[#d4af37] transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Precio */}
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-stone-400 mb-1 font-semibold">
                      Precio (ARS) *
                    </label>
                    <input
                      required
                      type="number"
                      placeholder="95000"
                      value={newPerfume.price}
                      onChange={(e) =>
                        setNewPerfume({ ...newPerfume, price: e.target.value })
                      }
                      className="w-full bg-[#1a0207]/80 border border-[#d4af37]/10 rounded-xl py-2.5 px-4 text-xs text-stone-100 focus:outline-none focus:border-[#d4af37] transition-colors"
                    />
                  </div>

                  {/* Selector de Archivo de Imagen */}
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-stone-400 mb-1 font-semibold">
                      Imagen del Perfume
                    </label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                        id="file-upload"
                      />
                      <label
                        htmlFor="file-upload"
                        className="w-full bg-[#1a0207]/80 border border-[#d4af37]/10 hover:border-[#d4af37]/50 rounded-xl py-2 px-4 text-xs text-stone-300 focus:outline-none transition-colors cursor-pointer flex items-center gap-2 justify-center"
                      >
                        <UploadCloud size={14} className="text-[#d4af37]" />
                        {imageFile
                          ? imageFile.name
                          : "Elegir archivo fotográfico..."}
                      </label>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isUploading}
                  className={`w-full bg-gradient-to-r from-[#d4af37] to-[#e5c060] text-[#1a0207] font-bold text-xs uppercase tracking-widest py-3.5 rounded-full transition-all duration-300 shadow-lg shadow-[#d4af37]/15 flex items-center justify-center gap-2 ${
                    isUploading
                      ? "opacity-50 cursor-not-allowed"
                      : "hover:scale-[1.01]"
                  }`}
                >
                  <PlusCircle size={16} />
                  {isUploading
                    ? "Procesando en Supabase..."
                    : "Guardar y Publicar en Tienda"}
                </button>
              </form>

              {/* Tips e información de S3 */}
              {/* <div className="pt-4 border-t border-[#d4af37]/10 text-[9px] text-stone-400 flex items-start gap-2">
                <Info
                  size={14}
                  className="text-[#d4af37] flex-shrink-0 mt-0.5"
                />
                <div>
                  <p>
                    Las fotos cargadas van al Storage Endpoint:{" "}
                    <code className="text-stone-300">
                      https://potphdmclxyfbkoghvsm.storage.supabase.co/storage/v1/s3
                    </code>{" "}
                    dentro de la carpeta{" "}
                    <code className="text-stone-300">image</code>.
                  </p>
                  <p className="mt-1">
                    Asegúrate de que la política de lectura de tu bucket "image"
                    sea pública para que los clientes puedan ver los perfumes
                    agregados.
                  </p>
                </div>
              </div> */}
            </div>

            {}
            {/* Panel de Vista Previa Real-Time */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="sticky top-28 w-full max-w-sm">
                {/* Cabecera de la Vista Previa */}
                <span className="text-[#d4af37] text-[10px] tracking-[0.2em] uppercase font-bold flex items-center gap-1.5 mb-3 justify-center">
                  <Eye size={12} /> VISTA PREVIA DEL PRODUCTO
                </span>

                {/* Card de perfume simulando grilla */}
                <div className="group bg-[#30030d]/20 border border-[#d4af37]/40 rounded-3xl overflow-hidden shadow-2xl relative flex flex-col justify-between">
                  {/* Badge de Vista Previa */}
                  <div className="absolute top-4 right-4 bg-purple-600 text-stone-100 text-[8px] uppercase tracking-wider font-extrabold px-2.5 py-1 rounded-full z-20 shadow-md">
                    Live Preview
                  </div>

                  {/* Imagen del Producto en Previsualización */}
                  <div className="relative bg-[#1a0207]/40 h-72 w-full overflow-hidden border-b border-[#d4af37]/5 flex items-center justify-center">
                    <span className="absolute top-3 left-3 text-[8px] uppercase tracking-[0.15em] font-semibold bg-[#d4af37]/10 text-[#e5c060] border border-[#d4af37]/20 px-2.5 py-1 rounded-full z-10">
                      {newPerfume.badge || "Novedad"}
                    </span>

                    {imagePreviewUrl ? (
                      <img
                        src={imagePreviewUrl}
                        alt="Previsualización"
                        className="w-full h-full object-cover transition-transform duration-500"
                      />
                    ) : (
                      <div className="text-center p-8 space-y-2">
                        <UploadCloud
                          size={40}
                          className="mx-auto text-stone-600 animate-bounce"
                        />
                        <p className="text-[10px] uppercase text-stone-500 font-semibold tracking-wider">
                          Esperando imagen...
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Detalles de Previsualización */}
                  <div className="p-5 flex flex-col justify-between flex-grow bg-[#1a0207]/60">
                    <div>
                      <p className="text-[8px] sm:text-[9px] uppercase tracking-widest text-[#d4af37] font-semibold mb-1">
                        {newPerfume.brand || "MARCA DEL PRODUCTO"}
                      </p>
                      <h3 className="font-serif text-sm sm:text-base font-bold text-stone-100 truncate">
                        {newPerfume.name || "Nombre del Perfume"}
                      </h3>
                      <p className="text-[9px] text-stone-400 font-medium mt-1 uppercase tracking-wider">
                        Presentación: {newPerfume.ml || 100} ml
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#d4af37]/5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] uppercase tracking-wider text-stone-400">
                          Precio
                        </span>
                        <span className="text-[#d4af37] font-bold font-serif text-sm sm:text-base">
                          {new Intl.NumberFormat("es-AR", {
                            style: "currency",
                            currency: "ARS",
                            minimumFractionDigits: 0,
                          }).format(Number(newPerfume.price) || 0)}
                        </span>
                      </div>
                      <button
                        disabled
                        className="w-full bg-gradient-to-r from-[#d4af37]/30 to-[#e5c060]/30 text-stone-400 font-bold py-2.5 rounded-xl text-[9px] sm:text-[10px] uppercase tracking-widest flex items-center justify-center gap-1.5 cursor-not-allowed"
                      >
                        Boton de Compra Activo
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {}
      {/* PANEL LATERAL DEL CARRITO */}
      <div
        className={`fixed inset-0 z-50 transition-opacity duration-300 ${isCartOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
      >
        <div
          onClick={() => setIsCartOpen(false)}
          className="absolute inset-0 bg-[#1a0207]/80 backdrop-blur-sm"
        />

        <div
          className={`absolute inset-y-0 right-0 w-full sm:max-w-md bg-[#30030d] border-l border-[#d4af37]/20 shadow-2xl flex flex-col justify-between transition-transform duration-300 transform ${isCartOpen ? "translate-x-0" : "translate-x-full"}`}
        >
          <div className="p-5 border-b border-[#d4af37]/10 flex items-center justify-between bg-[#1a0207]/40">
            <h3 className="font-serif text-lg sm:text-xl font-bold text-stone-100 flex items-center gap-2">
              <ShoppingBag className="text-[#d4af37]" size={20} /> Mi Carrito
            </h3>
            <button
              onClick={() => setIsCartOpen(false)}
              className="text-stone-400 hover:text-[#d4af37] w-8 h-8 rounded-full flex items-center justify-center bg-[#1a0207]/40 transition-colors focus:outline-none"
            >
              <X size={16} />
            </button>
          </div>

          <div className="p-5 space-y-4 overflow-y-auto flex-grow">
            {cart.length > 0 ? (
              cart.map((item) => (
                <div
                  key={item.id || item.name}
                  className="flex items-center gap-3 bg-[#1a0207]/30 p-3 border border-[#d4af37]/10 rounded-xl relative"
                >
                  <img
                    src={item.img}
                    alt={item.name}
                    className="w-12 h-12 object-cover bg-[#1a0207] rounded-lg border border-[#d4af37]/5"
                    onError={(e) => {
                      const img = e.currentTarget as HTMLImageElement;
                      img.src =
                        "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=500&q=80";
                    }}
                  />
                  <div className="flex-grow min-w-0">
                    <p className="text-[8px] text-[#d4af37] font-semibold uppercase tracking-wider leading-none truncate">
                      {item.brand}
                    </p>
                    <h4 className="text-[11px] sm:text-xs font-bold text-stone-200 mt-1 truncate">
                      {item.name} ({item.ml} ml)
                    </h4>
                    <p className="text-xs text-[#d4af37] font-semibold mt-0.5">
                      {new Intl.NumberFormat("es-AR", {
                        style: "currency",
                        currency: "ARS",
                        minimumFractionDigits: 0,
                      }).format(item.price)}
                    </p>
                  </div>

                  {/* Cantidad */}
                  <div className="flex items-center gap-2 bg-[#30030d] border border-[#d4af37]/20 px-2 py-1 rounded-lg">
                    <button
                      onClick={() => updateQuantity(item.id, -1)}
                      className="text-stone-400 hover:text-[#d4af37] p-0.5 transition-colors"
                    >
                      <Minus size={10} />
                    </button>
                    <span className="text-xs font-bold text-stone-200 min-w-[12px] text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      className="text-stone-400 hover:text-[#d4af37] p-0.5 transition-colors"
                    >
                      <Plus size={10} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-16">
                <ShoppingBag
                  className="mx-auto text-[#d4af37]/10 mb-3"
                  size={40}
                />
                <p className="text-stone-300 text-xs font-serif">
                  Tu carrito está vacío.
                </p>
                <p className="text-stone-500 text-[10px] mt-1">
                  Explorá nuestras fragancias y seleccioná tus favoritas.
                </p>
              </div>
            )}
          </div>

          {/* Checkout */}
          {cart.length > 0 && (
            <div className="p-5 border-t border-[#d4af37]/10 bg-[#1a0207]/60 space-y-4">
              <div className="flex items-center justify-between text-stone-200">
                <span className="text-[10px] uppercase tracking-wider">
                  Subtotal estimado:
                </span>
                <span className="font-serif font-bold text-base sm:text-lg text-[#d4af37]">
                  {new Intl.NumberFormat("es-AR", {
                    style: "currency",
                    currency: "ARS",
                    minimumFractionDigits: 0,
                  }).format(cartTotal)}
                </span>
              </div>
              <button
                onClick={handleCheckout}
                className="w-full bg-gradient-to-r from-[#d4af37] to-[#e5c060] hover:from-[#e5c060] hover:to-[#d4af37] text-[#1a0207] font-bold py-3.5 rounded-full text-[10px] uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all duration-300 shadow-md"
              >
                <MessageCircle size={16} /> Confirmar vía WhatsApp
              </button>
              <p className="text-[8px] sm:text-[9px] text-stone-500 text-center">
                Se generará un mensaje listo con tu orden para coordinar el
                retiro por Leandro N Alem 1580, Monte Grande.
              </p>
            </div>
          )}
        </div>
      </div>

      {}
      {/* MODAL DE MI CUENTA / INGRESO */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsUserModalOpen(false)}
            className="absolute inset-0 bg-[#1a0207]/90 backdrop-blur-sm"
          />

          <div className="relative bg-[#30030d] border border-[#d4af37]/30 rounded-2xl max-w-xs sm:max-w-sm w-full p-6 sm:p-8 overflow-hidden shadow-2xl z-10">
            <button
              onClick={() => setIsUserModalOpen(false)}
              className="absolute top-4 right-4 text-stone-400 hover:text-[#d4af37] w-8 h-8 rounded-full flex items-center justify-center bg-[#1a0207]/60 transition-colors"
            >
              <X size={14} />
            </button>

            <div className="text-center mb-6">
              <div className="w-11 h-11 rounded-full border border-[#d4af37]/40 flex items-center justify-center bg-[#1a0207] mx-auto mb-3">
                <User className="text-[#d4af37]" size={18} />
              </div>
              <h3 className="font-serif text-lg font-bold text-stone-100">
                Mi Cuenta
              </h3>
              <p className="text-stone-400 text-[9px] uppercase tracking-widest mt-1">
                Acceso Club MJ Exclusive
              </p>
            </div>

            {!session && (
              <form
                onSubmit={(e) => {
                  setIsUserModalOpen(false);
                  signIn(e);
                }}
                className="space-y-4"
              >
                <div>
                  <label
                    className="block text-[9px] uppercase tracking-wider text-stone-400 mb-1"
                    htmlFor="email"
                  >
                    E-mail
                  </label>
                  <input
                    required
                    type="email"
                    id="email"
                    placeholder="usuario@email.com"
                    className="w-full bg-[#1a0207]/60 border border-[#d4af37]/10 rounded-xl py-2 px-3 text-xs text-stone-100 focus:outline-none focus:border-[#d4af37] transition-colors"
                  />
                </div>
                <div>
                  <label
                    className="block text-[9px] uppercase tracking-wider text-stone-400 mb-1"
                    htmlFor="password"
                  >
                    Contraseña
                  </label>
                  <input
                    required
                    type="password"
                    id="password"
                    placeholder="••••••••"
                    className="w-full bg-[#1a0207]/60 border border-[#d4af37]/10 rounded-xl py-2 px-3 text-xs text-stone-100 focus:outline-none focus:border-[#d4af37] transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#d4af37] to-[#e5c060] hover:from-[#e5c060] hover:to-[#d4af37] text-[#1a0207] font-bold text-[10px] tracking-widest uppercase py-3 rounded-xl transition-all"
                >
                  Ingresar
                </button>
              </form>
            )}

            {session && (
              <div className="space-y-4">
                <p className="text-stone-300 text-[10px] font-semibold text-center">
                  ¡Bienvenido, Admin!
                </p>
                <button
                  onClick={signOut}
                  className="w-full bg-gradient-to-r from-[#d4af37] to-[#e5c060] hover:from-[#e5c060] hover:to-[#d4af37] text-[#1a0207] font-bold text-[10px] tracking-widest uppercase py-3 rounded-xl transition-all"
                >
                  Cerrar Sesión
                </button>
              </div>
            )}

            {/* <div className="mt-5 pt-4 border-t border-[#d4af37]/5 text-center text-[9px] text-stone-400">
              ¿No tenés cuenta?{" "}
              <a href="#" className="text-[#d4af37] hover:underline">
                Registrate acá
              </a>
            </div> */}
          </div>
        </div>
      )}

      {}
      {/* TOASTS CONTENEDOR (NOTIFICACIONES DINÁMICAS) */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="p-3 sm:p-4 rounded-xl border flex items-center gap-2.5 shadow-2xl transition-all duration-300 bg-[#30030d] border-[#d4af37]/40 text-stone-200 pointer-events-auto animate-slide-up"
          >
            {}
            {error ? (
              <XCircle className="text-rose-500 flex-shrink-0" size={16} />
            ) : (
              <CheckCircle className="text-[#d4af37] flex-shrink-0" size={16} />
            )}
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
              {t.message}
            </span>
          </div>
        ))}
      </div>

      {}
      {/* FOOTER */}
      <footer className="bg-[#1a0207] border-t border-[#d4af37]/10 py-12 text-center text-stone-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 space-y-6">
          <div className="flex justify-center items-center gap-2 text-[#d4af37] mb-2">
            <div className="h-[1px] w-6 bg-gradient-to-r from-transparent to-[#d4af37]"></div>
            <span className="font-serif text-base tracking-widest">
              MJ EXCLUSIVE
            </span>
            <div className="h-[1px] w-6 bg-gradient-to-l from-transparent to-[#d4af37]"></div>
          </div>

          <p className="max-w-sm mx-auto leading-relaxed text-[11px] text-stone-300">
            Boutique selecta de fragancias de diseñador, perfumes árabes e
            importados de autor.
          </p>

          <p className="text-[10px] uppercase tracking-widest text-[#d4af37] font-semibold">
            Leandro N Alem 1580, Monte Grande
          </p>

          <div className="flex justify-center gap-5 text-stone-300">
            {/* <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="hover:text-[#d4af37] transition-colors"><Instagram size={18} /></a>
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="hover:text-[#d4af37] transition-colors"><Facebook size={18} /></a> */}
            <a
              href="https://wa.me/5491112345678"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#d4af37] transition-colors"
            >
              <MessageCircle size={18} />
            </a>
          </div>

          <p className="text-[9px] text-stone-600 border-t border-[#d4af37]/5 pt-6">
            &copy; {new Date().getFullYear()} MJ EXCLUSIVE. Todos los derechos
            reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
