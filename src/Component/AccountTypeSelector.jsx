"use client";

import { CarFront, KeyRound } from "lucide-react";

export default function AccountTypeSelector({ value, onChange, error }) {
  const options = [
    {
      value: "customer",
      title: "Customer",
      description: "Rent cars and bikes for your journeys.",
      icon: KeyRound,
    },
    {
      value: "owner",
      title: "Owner",
      description: "List your vehicles and manage rental bookings.",
      icon: CarFront,
    },
  ];

  return (
    <fieldset className="account-field">
      <legend>Account type</legend>
      <div className="account-grid">
        {options.map((option) => {
          const Icon = option.icon;
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`account-card ${selected ? "selected" : ""}`}
              onClick={() => onChange(option.value)}
            >
              <Icon size={20} />
              <span>
                <strong>{option.title}</strong>
                <small>{option.description}</small>
              </span>
            </button>
          );
        })}
      </div>
      {error && <p className="field-error">{error.message}</p>}
    </fieldset>
  );
}
