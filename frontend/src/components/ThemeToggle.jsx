import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

/* Toggles the "dark" class on <html> and remembers the choice in the browser. */
export default function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved) return saved === "dark";
    } catch {}
    return true; // default: dark (futuristic look)
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  }, [dark]);

  return (
    <button
      onClick={() => setDark(!dark)}
      aria-label="Toggle theme"
      className="glass p-2.5 hover:shadow-glow transition-all duration-300 hover:scale-110"
    >
      {dark ? <Sun size={20} className="text-amber-300" /> : <Moon size={20} className="text-indigo-500" />}
    </button>
  );
}