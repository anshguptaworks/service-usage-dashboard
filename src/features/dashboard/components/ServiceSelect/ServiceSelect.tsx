import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Check, ChevronDown } from "lucide-react";

import styles from "./ServiceSelect.module.css";

const MENU_CLEARANCE = 14;

interface ServiceSelectProps {
  services: string[];
  service: string;
  onChange: (value: string) => void;
}

export const ServiceSelect = ({
  services,
  service,
  onChange,
}: ServiceSelectProps) => {
  const options = ["", ...services];
  const listId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const open = active !== null;
  const selected = options.indexOf(service);
  const label = (value: string) => value || "All services";

  useLayoutEffect(() => {
    if (!open) return;

    const position = () => {
      const menu = list.current;
      const button = trigger.current;
      if (!menu || !button) return;

      const rect = button.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom - MENU_CLEARANCE;
      const above = rect.top - MENU_CLEARANCE;
      const flip = below < menu.scrollHeight && above > below;

      menu.style.maxHeight = Math.max(0, flip ? above : below) + "px";
      menu.dataset.above = String(flip);
    };

    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (active !== null)
      list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (index: number) => {
    onChange(options[index]);
    setActive(null);
    trigger.current?.focus();
  };

  const handleKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const key = event.key;
    switch (key) {
      case "ArrowDown":
        setActive(
          active === null ? selected : Math.min(active + 1, options.length - 1),
        );
        break;
      case "ArrowUp":
        setActive(active === null ? selected : Math.max(active - 1, 0));
        break;
      case "Home":
        setActive(0);
        break;
      case "End":
        setActive(options.length - 1);
        break;
      case "Escape":
        setActive(null);
        break;
      case "Enter":
      case " ":
        if (active === null) setActive(selected);
        else choose(active);
        break;
      default: {
        if (key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey)
          return;
        const start = active ?? selected;
        const next = options
          .map((_, i) => (start + i + 1) % options.length)
          .find((i) =>
            label(options[i]).toLowerCase().startsWith(key.toLowerCase()),
          );
        if (next !== undefined) setActive(next);
      }
    }
    event.preventDefault();
  };

  return (
    <div className={styles.select}>
      <button
        type="button"
        role="combobox"
        ref={trigger}
        aria-label={"Service, " + label(service)}
        aria-controls={listId}
        aria-expanded={open}
        aria-activedescendant={open ? listId + "-" + active : undefined}
        onClick={(e) => {
          e.currentTarget.focus();
          setActive(open ? null : selected);
        }}
        onBlur={() => setActive(null)}
        onKeyDown={handleKey}
      >
        {label(service)}
        <ChevronDown />
      </button>
      <ul
        hidden={!open}
        id={listId}
        role="listbox"
        aria-label="Services"
        ref={list}
        onMouseDown={(e) => e.preventDefault()}
      >
        {options.map((name, i) => (
          <li
            key={name}
            role="option"
            id={listId + "-" + i}
            aria-selected={i === selected}
            data-active={i === active}
            onClick={() => choose(i)}
          >
            {label(name)}
            {selected === i && <Check />}
          </li>
        ))}
      </ul>
    </div>
  );
};
