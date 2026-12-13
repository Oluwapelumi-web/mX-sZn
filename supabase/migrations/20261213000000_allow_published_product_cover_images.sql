-- Keep product images in a private bucket. Anonymous visitors may receive
-- signed URLs only for files referenced by published storefront content.
drop policy if exists "Published product image files are readable" on storage.objects;
create policy "Published product image files are readable" on storage.objects
for select to anon, authenticated using (
  bucket_id = 'product-images'
  and (
    exists (
      select 1 from public.products as product
      where product.cover_image_path = storage.objects.name
        and product.is_published = true
    )
    or exists (
      select 1 from public.product_images as image
      join public.products as product on product.id = image.product_id
      where image.storage_path = storage.objects.name
        and product.is_published = true
    )
    or exists (
      select 1 from public.campaigns as campaign
      where campaign.image_path = storage.objects.name
        and campaign.is_active = true
        and (campaign.starts_at is null or campaign.starts_at <= now())
        and (campaign.ends_at is null or campaign.ends_at > now())
    )
  )
);
