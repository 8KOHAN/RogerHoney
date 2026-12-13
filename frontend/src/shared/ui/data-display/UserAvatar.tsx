import "./UserAvatar.css";
import type { AvatarBackground } from "../../../entities/user/model/types";
import i18n, { normalizeLanguage } from "../../i18n";

type UserAvatarProps = {
    background?: AvatarBackground;
    letter?: string;
    size?: "small" | "medium" | "large";
    label?: string;
};

export function UserAvatar({ background = "honey", letter = "R", size = "medium", label }: UserAvatarProps) {
    return (
        <span
            className={`profile-avatar profile-avatar--${background} profile-avatar--${size}`}
            role={label ? "img" : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
        >
            {letter.slice(0, 1).toLocaleUpperCase(normalizeLanguage(i18n.resolvedLanguage ?? i18n.language) === "uk" ? "uk-UA" : "en-US")}
        </span>
    );
}
