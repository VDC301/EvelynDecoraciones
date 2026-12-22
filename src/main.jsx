import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowRight, CalendarDays, Check, ChevronDown, Heart, Menu, Minus, Plus, Search, ShoppingBag, Sparkles, Truck, X } from "lucide-react";
import "./styles.css";

const categories = ["Todo", "Centros de mesa", "Manteles", "Forros de sillas", "Mesas y sillas", "Paquetes"];
const products = [
  { id: 1, name: "Centro de mesa clásico", category: "Centros de mesa", price: 18, unit: "por unidad", note: "Diseño elegante para mesas de invitados", tag: "Popular", tone: "rose", symbol: "✿" },
  { id: 2, name: "Mantel blanco premium", category: "Manteles", price: 12, unit: "por unidad", note: "Acabado limpio para celebraciones", tag: "Esencial", tone: "cream", symbol: "⌁" },
  { id: 3, name: "Forro de silla elegante", category: "Forros de sillas", price: 3, unit: "por unidad", note: "Disponible en diferentes estilos", tag: "Favorito", tone: "sage", symbol: "♧" },
  { id: 4, name: "Mesa rectangular", category: "Mesas y sillas", price: 10, unit: "por unidad", note: "Ideal para banquetes y reuniones", tag: "", tone: "sand", symbol: "▱" },
  { id: 5, name: "Silla para evento", category: "Mesas y sillas", price: 4, unit: "por unidad", note: "Comodidad para tus invitados", tag: "", tone: "blue", symbol: "⌂" },
  { id: 6, name: "Paquete celebración", category: "Paquetes", price: null, unit: "cotización", note: "Una combinación especial para tu evento", tag: "Personalizable", tone: "lavender", symbol: "✧" }
];

function App() {
  const [category, setCategory] = useState("Todo");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState({});
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [service, setService] = useState("Entrega e instalación");

  const visible = useMemo(() => products.filter(p =>
    (category === "Todo" || p.category === category) &&
    (p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase()))
  ), [category, search]);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const total = products.reduce((sum, p) => sum + (p.price || 0) * (cart[p.id] || 0), 0);
  const add = id => setCart(old => ({ ...old, [id]: (old[id] || 0) + 1 }));
  const change = (id, delta) => setCart(old => ({ ...old, [id]: Math.max(0, (old[id] || 0) + delta) }));

  function submitRequest() {
    if (!count) { setNotice("Agrega al menos un artículo a tu solicitud."); return; }
    if (!eventDate) { setNotice("Selecciona la fecha de tu evento para continuar."); return; }
    setNotice("Tu solicitud está lista para revisión. La confirmación será manual por Evelyn. Esta vista previa todavía no envía pedidos.");
  }

  return <div className="site-shell">
    <div className="announcement">Hacemos especiales los momentos que merecen recordarse <span>✦</span> Servicio en Maryland</div>
    <header className="header">
      <a className="brand" href="#inicio" aria-label="Evelyn Decoraciones, inicio">
        <span className="brand-mark">E<span>✦</span></span>
        <span className="brand-name">EVELYN <b>DECORACIONES</b><small>DETALLES QUE HACEN LA DIFERENCIA</small></span>
      </a>
      <nav className={menuOpen ? "nav nav-open" : "nav"}>
        <a href="#catalogo" onClick={() => setMenuOpen(false)}>Catálogo</a>
        <a href="#servicios" onClick={() => setMenuOpen(false)}>Servicios</a>
        <a href="#proceso" onClick={() => setMenuOpen(false)}>Cómo funciona</a>
      </nav>
      <div className="header-actions">
        <button className="icon-button search-toggle" aria-label="Buscar" onClick={() => document.getElementById("search").focus()}><Search size={19}/></button>
        <button className="cart-button" onClick={() => setCartOpen(true)}><ShoppingBag size={18}/> <span>Mi solicitud</span><b>{count}</b></button>
        <button className="icon-button mobile-menu" aria-label="Abrir menú" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button>
      </div>
    </header>

    <main>
      <section className="hero" id="inicio">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14}/> DECORACIÓN · ALQUILER · MOMENTOS</div>
          <h1>Tu celebración,<br/><em>con un toque</em><br/>inolvidable.</h1>
          <p>Encuentra los detalles perfectos para crear un evento hermoso. Nosotros te ayudamos a hacerlo realidad.</p>
          <div className="hero-buttons"><a className="primary-button" href="#catalogo">Explorar catálogo <ArrowRight size={17}/></a><a className="text-button" href="#servicios">Conoce nuestros servicios</a></div>
          <div className="hero-proof"><span><Check size={14}/> Atención personalizada</span><span><Check size={14}/> Servicio en Maryland</span></div>
        </div>
        <div className="hero-art">
          <div className="hero-image-frame">
            <div className="hero-visual"><div className="arch arch-back"></div><div className="arch arch-front"></div><div className="flower flower-one">✿</div><div className="flower flower-two">✽</div><div className="table-shape"></div><div className="candle candle-one"></div><div className="candle candle-two"></div><div className="visual-caption">CELEBRA A TU MANERA</div></div>
          </div>
          <div className="floating-note"><span>✧</span><div><b>Momentos únicos</b><small>Detalles pensados para ti</small></div></div>
          <div className="hero-stamp">E<br/><small>✦</small></div>
        </div>
      </section>

      <section className="trust-strip"><div><Sparkles/><span><b>Detalles especiales</b><small>Para cada celebración</small></span></div><div><Truck/><span><b>Entrega y recogida</b><small>Opciones flexibles</small></span></div><div><Heart/><span><b>Atención personal</b><small>Cada evento es diferente</small></span></div><div><CalendarDays/><span><b>Reserva con tiempo</b><small>Sujeto a disponibilidad</small></span></div></section>

      <section className="catalog-section" id="catalogo">
        <div className="section-heading"><div><div className="eyebrow">NUESTRA SELECCIÓN</div><h2>Prepara algo <em>memorable.</em></h2><p>Explora artículos y encuentra lo que tu celebración necesita.</p></div><div className="search-box"><Search size={17}/><input id="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar artículos..."/></div></div>
        <div className="category-row">{categories.map(c => <button key={c} className={category === c ? "category active" : "category"} onClick={() => setCategory(c)}>{c}</button>)}</div>
        <div className="product-grid">{visible.map((p, i) => <article className="product-card" key={p.id}>
          <div className={"product-art " + p.tone}><span className="product-index">0{i + 1}</span><span className="product-symbol">{p.symbol}</span><span className="product-art-label">EVELYN DECORACIONES</span>{p.tag && <span className="product-tag">{p.tag}</span>}</div>
          <div className="product-info"><div className="product-category">{p.category}</div><h3>{p.name}</h3><p>{p.note}</p><div className="product-bottom"><div>{p.price ? <><b>${p.price.toFixed(2)}</b><small>{p.unit}</small></> : <><b>A consultar</b><small>{p.unit}</small></>}</div><button className="add-button" onClick={() => add(p.id)} aria-label={"Agregar " + p.name}>{cart[p.id] ? <><Check size={16}/> {cart[p.id]}</> : <Plus size={18}/>}</button></div></div>
        </article>)}</div>
        {!visible.length && <p className="empty-state">No encontramos artículos con esa búsqueda.</p>}
        <p className="catalog-note">Los artículos, imágenes y precios mostrados son ejemplos de demostración. La disponibilidad y el precio final se confirman manualmente.</p>
      </section>

      <section className="service-section" id="servicios"><div className="service-intro"><div className="eyebrow">MÁS QUE DECORACIÓN</div><h2>Nos ocupamos de los detalles <em>contigo.</em></h2><p>Desde elegir los artículos hasta coordinar la entrega, queremos que el proceso sea sencillo.</p></div><div className="service-cards"><div className="service-card"><span>01</span><Truck/><h3>Entrega y recogida</h3><p>Coordinamos la entrega y el retorno de los artículos alquilados.</p></div><div className="service-card"><span>02</span><Sparkles/><h3>Instalación incluida</h3><p>Te ayudamos a preparar el espacio para que todo luzca especial.</p></div><div className="service-card"><span>03</span><Heart/><h3>Paquetes personalizados</h3><p>Combinaciones y cotizaciones según el estilo de tu celebración.</p></div></div></section>

      <section className="process-section" id="proceso"><div><div className="eyebrow">SENCILLO Y PERSONAL</div><h2>Así comienza tu <em>evento.</em></h2></div><div className="process-steps"><div><b>1</b><h3>Explora</h3><p>Elige artículos y cantidades.</p></div><div><b>2</b><h3>Solicita</h3><p>Indica la fecha y el servicio.</p></div><div><b>3</b><h3>Confirmamos</h3><p>Revisamos disponibilidad y depósito.</p></div><div><b>4</b><h3>¡A celebrar!</h3><p>Coordinamos los detalles contigo.</p></div></div></section>
    </main>

    <footer className="footer"><a className="brand footer-brand" href="#inicio"><span className="brand-mark">E<span>✦</span></span><span className="brand-name">EVELYN <b>DECORACIONES</b><small>DETALLES QUE HACEN LA DIFERENCIA</small></span></a><p>Creando espacios para celebrar los momentos importantes.</p><small>© {new Date().getFullYear()} Evelyn Decoraciones. Todos los derechos reservados.</small></footer>

    {cartOpen && <div className="overlay" onMouseDown={e => { if(e.target === e.currentTarget) setCartOpen(false); }}><aside className="cart-drawer"><div className="drawer-head"><div><span className="eyebrow">TU EVENTO COMIENZA AQUÍ</span><h2>Mi solicitud</h2></div><button className="icon-button" onClick={() => setCartOpen(false)} aria-label="Cerrar"><X/></button></div>
      <div className="drawer-items">{products.filter(p => cart[p.id]).map(p => <div className="drawer-item" key={p.id}><div className={"mini-art " + p.tone}>{p.symbol}</div><div className="drawer-product"><b>{p.name}</b><small>{p.price ? "$" + p.price.toFixed(2) + " " + p.unit : "Precio a consultar"}</small><div className="quantity"><button onClick={() => change(p.id, -1)}><Minus size={13}/></button><span>{cart[p.id]}</span><button onClick={() => add(p.id)}><Plus size={13}/></button></div></div></div>)}
      {count === 0 && <div className="drawer-empty"><ShoppingBag size={32}/><b>Tu solicitud está vacía</b><p>Agrega artículos del catálogo para comenzar.</p></div>}</div>
      <div className="request-form"><label>Fecha del evento<input type="date" value={eventDate} min={new Date().toISOString().slice(0,10)} onChange={e => setEventDate(e.target.value)}/></label><label>Servicio<select value={service} onChange={e => setService(e.target.value)}><option>Entrega e instalación</option><option>Recogida por el cliente</option><option>Entrega y recogida</option></select></label><div className="estimate"><span>Subtotal estimado</span><b>${total.toFixed(2)}</b></div><small className="deposit-note">Se requiere depósito de seguridad. El monto se confirma durante la revisión manual.</small><button className="primary-button submit-button" onClick={submitRequest}>Enviar solicitud para revisión <ArrowRight size={17}/></button>{notice && <p className="notice">{notice}</p>}<small className="demo-warning">Vista previa: no se envían pedidos ni se guardan datos todavía.</small></div>
    </aside></div>}
  </div>;
}

createRoot(document.getElementById("root")).render(<App/>);