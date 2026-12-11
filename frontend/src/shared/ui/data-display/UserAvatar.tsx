import "./UserAvatar.css";
import type { AvatarBackground } from "../../../entities/user/model/types";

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
            {letter.slice(0, 1).toLocaleUpperCase("uk-UA")}
        </span>
    );
}
