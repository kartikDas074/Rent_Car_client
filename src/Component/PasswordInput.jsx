"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({ label, error, registration, placeholder }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="auth-field">
      <label>{label}</label>
      <div className="password-wrap">
        <input
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          {...registration}
        />
        <button
          type="button"
          className="password-toggle"
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error && <p className="field-error">{error.message}</p>}
    </div>
  );
}
