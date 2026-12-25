import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { activeProject, withCampaign } from "@/components/formations/courseLinks";
import CallbackLink from "./CallbackLink";
import { contact, directLinks, firstCard, mainCta, more, renewal, siteNav } from "./siteNav";

// Inline SVG icons to avoid lucide-react bundle on critical path
const MenuIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
    <line x1="4" y1="12" x2="20" y2="12" />
    <line x1="4" y1="6" x2="20" y2="6" />
    <line x1="4" y1="18" x2="20" y2="18" />
  </svg>
);

const XIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const PhoneIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);

const ChevronDownIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const font = { fontFamily: '"DM Sans", Inter, sans-serif' };
const desktopItem =
  "relative flex items-center gap-0.5 px-1.5 py-2 min-h-11 text-[13px] 2xl:text-sm font-medium rounded-lg whitespace-nowrap text-white/90 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e7c173] after:absolute after:bottom-1.5 after:left-1.5 after:right-1.5 after:h-[1.5px] after:origin-left after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-200 after:bg-[#e7c173]";
const cta =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-[#e7c173] px-4 py-2 text-sm font-bold text-[#103628] whitespace-nowrap hover:bg-[#f8dca0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const mobileLink =
  "flex min-h-12 items-center rounded-lg px-3 text-base font-semibold text-[#103628] hover:bg-[#eef4ef] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#103628]";
const chip =
  "flex min-h-12 items-center justify-center rounded-lg border border-[#103628]/25 bg-white px-2 text-center text-sm font-semibold leading-tight text-[#103628] hover:bg-[#eef4ef] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#103628]";

/** Sur l’accueil, le rappel s’ouvre dans la page avec le projet en cours. */
const Header = ({ onCallback }: { onCallback?: () => void }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  // Le premier clic après survol confirme l’ouverture au lieu de la refermer.
  const hovered = useRef<string | null>(null);
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  const { pathname, search, hash, key } = useLocation();

  // Les fiches initiales peuvent recréer l’objet location au premier clic
  // sans changer de page. Garder le menu ouvert tant que l’URL reste la même.
  useEffect(() => {
    setIsMenuOpen(false);
    setMoreOpen(false);
    setOpenSubmenu(null);
    hovered.current = null;
  }, [pathname, search, hash, key]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia?.("(min-width: 1280px)");
    const close = () => setIsMenuOpen(false);
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      close();
      menuButton.current?.focus({ preventScroll: true });
    };
    desktop?.addEventListener?.("change", close);
    document.addEventListener("keydown", escape);
    return () => {
      desktop?.removeEventListener?.("change", close);
      document.removeEventListener("keydown", escape);
      document.body.style.overflow = previous;
    };
  }, [isMenuOpen]);

  // Les liens internes gardent les paramètres de campagne, jamais de donnée personnelle.
  const to = (path: string) =>
    pathname === "/" && path.startsWith("/#") ? { search, hash: path.slice(1) } : withCampaign(path, search);
  // Sur une fiche métier, le métier affiché reste celui du rappel.
  const project = activeProject(pathname, /^\/formations\/(continue-)?(taxi|vtc|vmdtr)\/?$/.test(pathname) ? "" : search);
  function closeMenuForCallback() {
    setIsMenuOpen(false);
    return menuButton.current;
  }
  const callbackButton = (extra = "") =>
    onCallback ? (
      <button type="button" className={cta + extra} onClick={() => { setIsMenuOpen(false); onCallback(); }}>
        {mainCta}
      </button>
    ) : (
      <CallbackLink className={cta + extra} project={project} onOpen={isMenuOpen ? closeMenuForCallback : undefined}>
        {mainCta}
      </CallbackLink>
    );

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 bg-[#103628] shadow-md" style={font}
        onKeyDown={(event) => {
          if (event.key === "Escape" && openSubmenu) {
            event.currentTarget.querySelector<HTMLButtonElement>('nav button[aria-expanded="true"]')?.focus();
            setOpenSubmenu(null);
            hovered.current = null;
          }
        }}>
        <div className="container-custom px-3 lg:px-4">
          <div className="flex items-center justify-between gap-2 h-[72px] lg:h-[80px]">
            <Link
              to="/"
              className="flex-shrink-0 flex items-center gap-2"
              onClick={(e) => {
                if (pathname === "/") {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
            >
              <picture>
                <source type="image/webp" media="(max-width: 880px)" srcSet="/images/ecole-t3p-mobile.webp" />
                <img src="/images/ecole-t3p-logo-white.svg" alt="ÉCOLE T3P — Centre de Formation Agréé" className="h-[48px] lg:h-[56px] w-auto block" width={187} height={56} loading="eager" decoding="async" />
              </picture>
            </Link>

            <nav aria-label="Navigation principale" className="hidden xl:flex items-center gap-0.5">
              {siteNav.map((item) =>
                "children" in item ? (
                  <div
                    key={item.name}
                    className="relative"
                    onMouseEnter={() => { hovered.current = item.name; setOpenSubmenu(item.name); }}
                    onMouseLeave={() => { hovered.current = null; setOpenSubmenu(null); }}
                    onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpenSubmenu(null); }}
                  >
                    <button type="button" aria-expanded={openSubmenu === item.name}
                      onClick={(event) => {
                        const firstClick = event.detail > 0 && hovered.current === item.name;
                        hovered.current = null;
                        setOpenSubmenu(firstClick || openSubmenu !== item.name ? item.name : null);
                      }}
                      className={desktopItem}>
                      {item.name}
                      <ChevronDownIcon className={`w-4 h-4 transition-transform ${openSubmenu === item.name ? "rotate-180" : ""}`} />
                    </button>
                    {/* pt-2 : pont invisible entre le bouton et le sous-menu */}
                    <div
                      className={`absolute top-full pt-2 min-w-[230px] z-50 transition-all duration-150 origin-top ${item === more ? "right-0" : "left-0"} ${
                        openSubmenu === item.name
                          ? "opacity-100 scale-y-100 pointer-events-auto"
                          : "invisible opacity-0 scale-y-95 pointer-events-none"
                      }`}
                    >
                      <div className="rounded-xl border border-[#dfe6df] bg-white py-2 shadow-lg">
                        {item.children.map((child) => (
                          <Link
                            key={child.path}
                            to={to(child.path)}
                            className="block px-4 py-2.5 text-sm text-[#152f25] hover:bg-[#eef4ef] hover:text-[#103628] focus-visible:bg-[#eef4ef] focus-visible:outline-none"
                          >
                            {item === more ? child.name : item.name + " " + child.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <Link key={item.path} to={to(item.path)} className={desktopItem}>
                    {item.name}
                  </Link>
                )
              )}
            </nav>

            <div className="hidden xl:flex flex-shrink-0 items-center gap-3">
              <a
                href="tel:+33188750555"
                className="hidden 2xl:flex min-h-11 items-center gap-1 text-sm font-semibold whitespace-nowrap text-white/90 hover:text-white"
              >
                <PhoneIcon className="w-3.5 h-3.5" />
                01 88 75 05 55
              </a>
              {callbackButton()}
            </div>

            <div className="flex items-center gap-2 xl:hidden">
              <a
                href="tel:+33188750555"
                className="w-11 h-11 rounded-full flex items-center justify-center bg-white/20 text-white"
                aria-label="Appeler le 01 88 75 05 55"
              >
                <PhoneIcon />
              </a>
              <span className="hidden sm:block">{callbackButton()}</span>
              <button
                type="button"
                ref={menuButton}
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="w-11 h-11 flex items-center justify-center text-white"
                aria-expanded={isMenuOpen}
                aria-controls="menu-mobile"
                aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              >
                {isMenuOpen ? <XIcon /> : <MenuIcon />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <div
        id="menu-mobile"
        hidden={!isMenuOpen}
        style={font}
        className="fixed inset-0 top-[72px] lg:top-[80px] xl:hidden bg-white z-[60] overflow-y-auto overscroll-contain"
      >
        <nav aria-label="Menu" className="container-custom py-4 pb-32">
          {[firstCard, renewal].map((group) => (
            <div key={group.name} className="mb-4" role="group" aria-label={group.name}>
              <p className="mb-2 px-1 text-sm font-bold uppercase tracking-wide text-[#805611]">{group.name}</p>
              <div className="grid grid-cols-3 gap-2">
                {group.children.map((child) => (
                  <Link key={child.path} to={to(child.path)} className={chip}
                    aria-label={group.name + " " + child.name}>
                    {child.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
          <div className="border-t border-[#dfe6df] pt-2">
            {[...directLinks, contact].map((link) => (
              <Link key={link.path} to={to(link.path)} className={mobileLink}>{link.name}</Link>
            ))}
            <button
              type="button"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(!moreOpen)}
              className={mobileLink + " w-full justify-between"}
            >
              {more.name}
              <ChevronDownIcon className={`w-5 h-5 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
            </button>
            <div hidden={!moreOpen} className="pl-3">
              {more.children.map((child) => (
                <Link key={child.path} to={to(child.path)} className={mobileLink + " font-medium"}>{child.name}</Link>
              ))}
            </div>
          </div>
          <div className="mt-4 border-t border-[#dfe6df] pt-4 space-y-3">
            {callbackButton(" w-full min-h-12 text-base")}
            <a
              href="tel:+33188750555"
              className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#103628]/25 font-semibold text-[#103628]"
            >
              <PhoneIcon className="w-5 h-5" />
              01 88 75 05 55
            </a>
          </div>
        </nav>
      </div>
    </>
  );
};

export default Header;
