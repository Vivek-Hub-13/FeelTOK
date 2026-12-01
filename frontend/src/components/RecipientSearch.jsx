import { useEffect, useRef, useState } from "react";
import { searchUsers } from "../services/userService";

export function RecipientAvatar({ user }) {
  const initials = user.displayName.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  return (
    <span className="relative w-8 h-8 rounded-full bg-[#780000] text-[#FBF2E1] flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden">
      {initials}
      {user.avatarUrl && <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover" onError={(event) => { event.currentTarget.hidden = true; }} />}
    </span>
  );
}

export default function RecipientSearch({ value, onChange, disabled, label = "Recipient:" }) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef(null);
  const showResults = open && !value && query.trim().length >= 2;

  useEffect(() => {
    if (value || query.trim().length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const users = await searchUsers(query.trim(), controller.signal);
        if (!controller.signal.aborted) setMatches(users);
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message || "Could not search users. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, value]);

  const changeQuery = (event) => {
    const text = event.target.value;
    setQuery(text);
    setMatches([]);
    setError("");
    setLoading(text.trim().length >= 2);
    setActive(-1);
    setOpen(true);
  };

  const select = (user) => {
    onChange(user);
    setQuery("");
    setMatches([]);
    setLoading(false);
    setOpen(false);
    setActive(-1);
  };

  const remove = () => {
    onChange(null);
    setQuery("");
    setMatches([]);
    setError("");
    setLoading(false);
    requestAnimationFrame(() => input.current?.focus());
  };

  const keyDown = (event) => {
    if (event.key === "Escape") { setOpen(false); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (matches.length) setActive((previous) => previous < 0
        ? (event.key === "ArrowDown" ? 0 : matches.length - 1)
        : (previous + (event.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
    }
    if (event.key === "Enter" && !value) {
      event.preventDefault();
      if (showResults && !loading && !error && matches.length) select(matches[active < 0 ? 0 : active]);
    }
  };

  return (
    <div className="relative" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <label htmlFor={value ? "recipient-remove" : "emotion-recipient"} className="block text-xs font-semibold text-[#780000] mb-1">{label}</label>
      {value ? (
        <div className="w-full min-h-[46px] px-3 py-2 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] flex items-center gap-2">
          <RecipientAvatar user={value} />
          <span className="text-xs font-semibold flex-1 min-w-0 break-words">{value.displayName}</span>
          <button id="recipient-remove" type="button" disabled={disabled} onClick={remove}
            className="text-xs font-bold underline disabled:opacity-50" aria-label="Remove recipient">Remove</button>
        </div>
      ) : (
        <input id="emotion-recipient" ref={input} type="text" maxLength={100} autoComplete="off"
          role="combobox" aria-autocomplete="list" aria-expanded={showResults}
          aria-controls="recipient-options" aria-activedescendant={showResults && active >= 0 ? `recipient-option-${active}` : undefined}
          aria-describedby="recipient-help" value={query} onChange={changeQuery} onKeyDown={keyDown}
          onFocus={() => setOpen(true)} disabled={disabled} placeholder="Search registered users"
          className="w-full h-[46px] px-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40" />
      )}
      {!value && <p id="recipient-help" className="text-[11px] text-[#780000]/70 mt-1">Type at least two characters and select a user.</p>}
      {showResults && (
        <div className="absolute top-full left-0 right-0 mt-1 z-20 bg-white border border-[#780000]/30 rounded-[10px] shadow-sm max-h-64 overflow-y-auto">
          {loading ? <p role="status" className="p-3 text-xs text-[#780000]">Searching...</p>
            : error ? <p role="alert" className="p-3 text-xs text-[#780000]">{error}</p>
            : !matches.length ? <p role="status" className="p-3 text-xs text-[#780000]">No matching users found.</p> : null}
          <ul id="recipient-options" role="listbox" aria-label="Matching users">
            {!loading && !error && matches.map((user, index) => (
              <li key={user._id} id={`recipient-option-${index}`} role="option" aria-selected={active === index}>
                <button type="button" tabIndex={-1} onMouseDown={(event) => event.preventDefault()}
                  onClick={() => select(user)} onMouseEnter={() => setActive(index)}
                  className={`w-full flex items-center gap-2 p-3 text-left text-xs font-semibold text-[#780000] hover:bg-[#F3D4AB]/60 ${active === index ? "bg-[#F3D4AB]/60" : ""}`}>
                  <RecipientAvatar user={user} /><span className="break-words">{user.displayName}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
