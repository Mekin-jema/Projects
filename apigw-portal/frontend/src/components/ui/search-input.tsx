"use client";

import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Input } from "./input";

export function SearchInput({
  value,
  onChange,
  placeholder,
}: Readonly<{
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}>) {
  const t = useTranslations("catalog");
  return (
    <div className="ui-search-input">
      <Search aria-hidden="true" size={15} />
      <Input
        aria-label={placeholder}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type="search"
        value={value}
      />
      {value ? (
        <button
          aria-label={t("offers.clearSearch")}
          className="ui-search-clear"
          onClick={() => onChange("")}
          type="button"
        >
          <X size={14} />
        </button>
      ) : null}
    </div>
  );
}
