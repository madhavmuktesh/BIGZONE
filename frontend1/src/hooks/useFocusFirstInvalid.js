import { useEffect } from "react";

const INVALID = '[aria-invalid="true"], .is-invalid';

export const useFocusFirstInvalid = () => {
  useEffect(() => {
    const onSubmit = (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;

      window.setTimeout(() => {
        const invalid = [...form.querySelectorAll(INVALID)].find((el) => typeof el.focus === "function");
        if (!invalid || invalid === document.activeElement) return;
        invalid.focus({ preventScroll: true });
        invalid.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 80);
    };

    document.addEventListener("submit", onSubmit, true);
    return () => document.removeEventListener("submit", onSubmit, true);
  }, []);
};
