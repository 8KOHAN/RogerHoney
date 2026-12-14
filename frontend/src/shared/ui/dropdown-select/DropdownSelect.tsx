import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import "./DropdownSelect.css";

export type DropdownSelectValue = string | number | null;

export type DropdownSelectOption<T extends DropdownSelectValue> = {
    value: T;
    label: ReactNode;
    triggerLabel?: ReactNode;
    className?: string;
    disabled?: boolean;
};

type DropdownSelectProps<T extends DropdownSelectValue> = {
    options: DropdownSelectOption<T>[];
    value: T;
    onChange: (value: T) => void;
    placeholder?: string;
    ariaLabel?: string;
    ariaLabelledBy?: string;
    className?: string;
    triggerClassName?: string;
    menuClassName?: string;
    optionClassName?: string;
    disabled?: boolean;
    required?: boolean;
    emptyMessage?: ReactNode;
    showEmptyMessage?: boolean;
};

export function DropdownSelect<T extends DropdownSelectValue>({
    options,
    value,
    onChange,
    placeholder,
    ariaLabel,
    ariaLabelledBy,
    className = "",
    triggerClassName = "",
    menuClassName = "",
    optionClassName = "",
    disabled = false,
    required = false,
    emptyMessage,
    showEmptyMessage = false,
}: DropdownSelectProps<T>) {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const generatedId = useId().replace(/:/g, "");
    const listboxId = `shared-select-options-${generatedId}`;
    const selectedOption = options.find((option) => Object.is(option.value, value));

    useEffect(() => {
        if (!isOpen) return;

        const handlePointerDown = (event: PointerEvent) => {
            if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
                setIsOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setIsOpen(false);
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setIsOpen(true);
        }
    };

    const wrapperClassName = ["shared-select", className].filter(Boolean).join(" ");
    const triggerClasses = [
        "shared-select__trigger",
        isOpen ? "is-open" : "",
        triggerClassName,
    ].filter(Boolean).join(" ");

    return (
        <div className={wrapperClassName} ref={rootRef}>
            <button
                type="button"
                className={triggerClasses}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledBy}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-controls={listboxId}
                aria-required={required || undefined}
                disabled={disabled}
                onClick={() => setIsOpen((open) => !open)}
                onKeyDown={handleTriggerKeyDown}
            >
                <span className={!selectedOption ? "is-placeholder" : ""}>
                    {selectedOption?.triggerLabel ?? selectedOption?.label ?? placeholder ?? t("common.chooseValue")}
                </span>
                <span className={`shared-select__chevron${isOpen ? " is-open" : ""}`} aria-hidden="true" />
            </button>
            {isOpen && (
                <div
                    className={["shared-select__menu", menuClassName].filter(Boolean).join(" ")}
                    id={listboxId}
                    role="listbox"
                    aria-label={ariaLabel}
                    aria-labelledby={ariaLabelledBy}
                >
                    {options.map((option) => {
                        const isSelected = Object.is(option.value, value);
                        return (
                            <button
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                disabled={option.disabled}
                                className={[
                                    "shared-select__option",
                                    isSelected ? "is-selected" : "",
                                    optionClassName,
                                    option.className ?? "",
                                ].filter(Boolean).join(" ")}
                                key={`${typeof option.value}-${String(option.value)}`}
                                onClick={() => {
                                    onChange(option.value);
                                    setIsOpen(false);
                                }}
                            >
                                <span>{option.label}</span>
                                {isSelected && <span className="shared-select__check" aria-hidden="true">✓</span>}
                            </button>
                        );
                    })}
                    {showEmptyMessage && emptyMessage && (
                        <p className="shared-select__empty">{emptyMessage}</p>
                    )}
                </div>
            )}
        </div>
    );
}
