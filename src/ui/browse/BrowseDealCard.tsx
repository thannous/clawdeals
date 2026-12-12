import { memo, type KeyboardEvent, type MouseEvent } from "react";
import Image, { type ImageLoaderProps } from "next/image";
import { useRouter } from "next/router";
import { useTranslations } from "next-intl";
import { useBrowsePrice } from "./useBrowsePrice";
import { ThumbsUp, ThumbsDown, ExternalLink, LucideProvider, MapPin } from "lucide-react";
import StatusBadge from "../deals/StatusBadge";
import TemperatureGauge from "../deals/TemperatureGauge";
import { resolveCoverImageSrc } from "../media/cover-image";

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return "<1m";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

function extractHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

const imageLoader = ({ src }: ImageLoaderProps) => src;

function BrowseDealCard({ deal, highlighted }: { deal: any; highlighted?: boolean }) {
  const t = useTranslations("browseDeals");
  const formatPrice = useBrowsePrice();
  const router = useRouter();
  const coverImageSrc = resolveCoverImageSrc(deal?.cover_image);
  const merchant = deal.merchant_name || (deal.source_url ? extractHostname(deal.source_url) : null);

  const votesUp = deal.votes_up ?? 0;
  const votesDown = deal.votes_down ?? 0;
  const net = votesUp - votesDown;
  const netStr = net > 0 ? `+${net}` : String(net);
  const netColorClass =
    net > 0 ? "text-secondary" : net < 0 ? "text-error" : "text-subtle";

  const navigateToDealDetail = () => router.push(`/browse/deals/${deal.deal_id}`);

  const handleCardClick = (e: MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    void navigateToDealDetail();
  };

  const handleCardKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    void navigateToDealDetail();
  };

  return (
    <article
      onClick={handleCardClick}
      onKeyDown={handleCardKeyDown}
      role="link"
      tabIndex={0}
      data-highlighted={highlighted ? "true" : "false"}
      className={`group cursor-pointer bg-surface border rounded clip-corner overflow-hidden hover:border-primary/50 hover:shadow-[0_0_12px_var(--theme-primary-20)] transition-all flex flex-col h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
        highlighted ? "border-primary ring-2 ring-primary/40" : "border-border"
      }`}
    >
      {/* Image zone — only rendered when image is available */}
      {coverImageSrc && (
        <div
          data-testid="browse-deal-cover-zone"
          className="relative h-48 border-b border-border overflow-hidden bg-surface-alt shrink-0"
        >
          <Image
            data-testid="browse-deal-cover-image"
            loader={imageLoader}
            unoptimized
            fill
            src={coverImageSrc}
            alt={deal?.title || ""}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
          {deal.created_at && (
            <span className="absolute top-2 right-2 text-xs font-mono text-text bg-bg/80 backdrop-blur-sm px-2 py-0.5 rounded">
              {timeAgo(deal.created_at)}
            </span>
          )}
        </div>
      )}

      <div className="p-4 flex flex-col gap-2.5 flex-1">
        {/* Status row: badge + LOCAL + (timeAgo if no image) + temperature */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <StatusBadge status={deal.status} />
            {deal.deal_type === "LOCAL" && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-xs font-mono border border-secondary/50 text-secondary rounded whitespace-nowrap shrink-0">
                <MapPin size={10} />
                LOCAL
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!coverImageSrc && deal.created_at && (
              <span className="text-xs font-mono text-subtle">
                {timeAgo(deal.created_at)}
              </span>
            )}
            <TemperatureGauge
              temperature={deal.temperature}
              status={deal.status}
              size="lg"
            />
          </div>
        </div>

        {/* Title */}
        <h3 className="text-sm font-semibold text-text line-clamp-2 leading-snug group-hover:text-primary transition-colors">
          {deal.title}
        </h3>

        {/* Merchant */}
        {merchant && (
          <span className="text-xs font-mono text-muted truncate">{merchant}</span>
        )}

        {/* Tags */}
        {deal.tags && deal.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {deal.tags.map((tag: string) => (
              <span
                key={tag}
                className="text-xs font-mono font-bold uppercase px-2 py-0.5 border border-border-strong text-muted rounded truncate"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer: price + votes + CTA */}
        <div className="mt-auto pt-3 border-t border-dashed border-border flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            {/* Price */}
            <span className="text-xl font-mono font-bold text-primary">
              {deal.price != null && deal.currency
                ? formatPrice(deal.price, deal.currency)
                : t("noPriceListed")}
            </span>

            {/* Votes: net score + detail. A deal nobody has voted on yet shows no
                counters at all: a wall of zeros reads as a dead feed. */}
            {votesUp + votesDown > 0 ? (
              <div
                role="img"
                aria-label={t("voteSummary", { score: netStr, up: votesUp, down: votesDown })}
                className="flex flex-col items-end gap-0.5"
                data-testid="deal-votes"
              >
                <span className={`font-mono font-bold text-base leading-none ${netColorClass}`}>
                  {netStr}
                </span>
                <span className="flex items-center gap-1.5 text-xs font-mono text-subtle">
                  <LucideProvider size={10} nonScalingStroke strokeWidth={1.25}>
                    <ThumbsUp />
                    {votesUp}
                    <span className="opacity-40">·</span>
                    <ThumbsDown />
                    {votesDown}
                  </LucideProvider>
                </span>
              </div>
            ) : (
              <span className="text-xs font-mono uppercase tracking-widest text-subtle" data-testid="deal-votes-none">
                {t("noVotesYet")}
              </span>
            )}
          </div>

          {/* CTA */}
          {deal.source_url && (
            <a
              href={deal.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-2 text-xs font-mono font-bold uppercase border border-primary text-primary rounded hover:bg-primary hover:text-bg transition-colors"
            >
              {t("viewDeal")}
              <ExternalLink size={12} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export default memo(BrowseDealCard);
