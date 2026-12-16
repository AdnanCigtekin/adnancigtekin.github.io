import { useEffect, useRef, useState } from "react";
import { careerInformation } from "../consts/careerInformation";
import { jobTitle } from "../consts/personalInformations";
import portrait from "../resources/pp.jpg";
import { ContactContainer } from "./ContactContainer";
import { readLogo } from "./logoColor";
import "./Tour.css";

const stops = [...careerInformation].reverse();

const profileColor = [.12, .64, 1];

function tourTheme(color: number[]) {
  // Use the same RGB proportions as the shader, with lighter tints for text.
  const channels = (scale: number, lift = 0) =>
    color.map(c => Math.round(255 * (c * scale + lift))).join(", ");
  return {
    "--neon": channels(1),
    "--glow": channels(.55, .45),
    "--light": channels(.32, .68),
    "--ink": channels(.075, .022),
    "--panel": channels(.14, .05)
  } as React.CSSProperties;
}

export function Tour() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [logoColor, setLogoColor] = useState(profileColor);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const job = stops[index - 1];
  const color = job ? logoColor : profileColor;
  const move = (delta: number) =>
    setIndex(i => (i + delta + stops.length + 1) % (stops.length + 1));

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let dispose: () => void;
    const surface = canvas.current;
    const modal = dialog.current;
    const onClose = () => setOpen(false);
    modal.addEventListener("close", onClose);
    import("./city").then(({ startCity }) => {
      if (!cancelled) dispose = startCity(surface);
    }).catch(() => {
      // Keep the accessible tour usable without WebGL or the lazy chunk.
      if (!cancelled) surface.hidden = true;
    });
    return () => {
      cancelled = true;
      modal.removeEventListener("close", onClose);
      if (dispose) dispose();
    };
  }, [open]);

  return <>
    <button className="tour-launch" onClick={() => {
      setIndex(0);
      setLogoColor(profileColor);
      dialog.current.showModal();
      setOpen(true);
    }}>
      <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" aria-hidden="true">
        <path d="M12 1 22 6.5v11L12 23 2 17.5v-11ZM2 6.5 12 12l10-5.5M12 12v11" strokeWidth="1.6"/>
      </svg>
      Explore in 3D
    </button>
    <dialog className="tour" style={tourTheme(color)} ref={dialog} aria-label="3D portfolio"
      onKeyDown={e => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}>
      {open && <div className="tour-view">
        <canvas ref={canvas} data-stop={index} data-color={color.join(",")} aria-hidden="true" />
        <header>
          <button onClick={() => dialog.current.close()}>← Back to site</button>
          <ContactContainer />
        </header>
        <div className="tour-projection">
          <div className="tour-hologram" key={index}>
            <img src={job ? job.LogoUrl : portrait}
              onLoad={event => {
                if (job) setLogoColor(readLogo(event.currentTarget) || profileColor);
              }}
              onError={() => setLogoColor(profileColor)}
              alt={job ? job.Company + " logo" : "Adnan Çığtekin"} />
          </div>
        </div>
        <main aria-live="polite" aria-atomic="true">
          <small>{job ? job.StartDate + " — " + job.EndDate : "01 / Profile"}</small>
          <h2>{job ? job.Company : <>Adnan<br/>Çığtekin</>}</h2>
          <strong>{job ? job.Title : jobTitle}</strong>
          <p>{job ? job.JobDescription : "From web apps to big data platforms and search engines. Explore my career, one stop at a time."}</p>
        </main>
        <nav aria-label="Career tour">
          <button aria-label="Previous stop" onClick={() => move(-1)}>←</button>
          <div className="tour-track">
            {["Profile", ...stops.map(s => s.Company)].map((name, i) =>
              <button key={i} aria-current={index === i ? "step" : undefined}
                aria-label={i + 1 + ". " + name} onClick={() => setIndex(i)}>
                0{i + 1}<span>{name}</span>
              </button>)}
          </div>
          <button aria-label="Next stop" onClick={() => move(1)}>→</button>
        </nav>
      </div>}
    </dialog>
  </>;
}
