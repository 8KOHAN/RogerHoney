import type { FormEvent } from "react";
import type { AvatarBackground } from "../../../../../entities/user/model/types";
import { useTranslation } from "react-i18next";
import { UserAvatar } from "../../../../../shared/ui/data-display/UserAvatar";
import "./ProductCommentForm.css";

type ProductCommentFormProps = {
  avatarBackground?: AvatarBackground;
  avatarLetter?: string;
  canComment: boolean;
  commentText: string;
  isSending: boolean;
  onCommentTextChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function ProductCommentForm({
  avatarBackground,
  avatarLetter,
  canComment,
  commentText,
  isSending,
  onCommentTextChange,
  onSubmit,
}: ProductCommentFormProps) {
  const { t } = useTranslation();

  return (
    <form className="product-comment-form" onSubmit={onSubmit}>
      <UserAvatar background={avatarBackground} letter={avatarLetter} size="medium" />
      <div className="product-comment-compose">
        <textarea
          value={commentText}
          onChange={(event) => onCommentTextChange(event.target.value)}
          rows={3}
          maxLength={2000}
          minLength={2}
          placeholder={t("productDetail.commentPlaceholder")}
          aria-label={t("productDetail.commentAria")}
          disabled={!canComment || isSending}
        />
        <div className="product-comment-compose-bottom">
          <span>{commentText.length}/2000</span>
          <button type="submit" disabled={!canComment || isSending || commentText.trim().length < 2}>
            {isSending ? t("common.publishing") : t("common.publish")}
          </button>
        </div>
      </div>
    </form>
  );
}
