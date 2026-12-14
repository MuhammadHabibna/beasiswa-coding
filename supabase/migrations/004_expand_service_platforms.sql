-- Expand service_orders.platform check constraint to support X (Twitter) and all ScrapeCreators platforms
alter table public.service_orders
  drop constraint if exists service_orders_platform_check;

alter table public.service_orders
  add constraint service_orders_platform_check
  check (
    platform in (
      'youtube',
      'tiktok',
      'instagram',
      'x',
      'facebook',
      'threads',
      'linkedin',
      'reddit',
      'pinterest',
      'bluesky',
      'twitch',
      'telegram',
      'tiktok_shop',
      'other'
    )
  );
