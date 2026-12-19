"""Convert heavy PNG visual assets in storefront & artist-admin into fast WebP assets."""

from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


def convert_image(
    src_path: Path,
    dest_path: Path,
    max_width: int | None = None,
    quality: int = 86,
) -> tuple[int, int]:
    orig_bytes = src_path.stat().st_size
    with Image.open(src_path) as im:
        has_alpha = im.mode in ("RGBA", "LA") or (
            im.mode == "P" and "transparency" in im.info
        )
        converted = im.convert("RGBA" if has_alpha else "RGB")
        if max_width and converted.width > max_width:
            new_h = max(1, round(converted.height * (max_width / converted.width)))
            converted = converted.resize((max_width, new_h), Image.Resampling.LANCZOS)

        dest_path.parent.mkdir(parents=True, exist_ok=True)
        converted.save(
            dest_path,
            format="WEBP",
            quality=quality,
            method=6,
        )
    return orig_bytes, dest_path.stat().st_size


def main() -> None:
    jobs: list[tuple[Path, Path, int | None, int]] = []

    for app in ("storefront", "artist-admin"):
        public_dir = ROOT / "apps" / app / "public"
        arch_png = public_dir / "images" / "atelier-arch-background.png"
        if arch_png.exists():
            jobs.append((arch_png, arch_png.with_suffix(".webp"), 1672, 84))

        logo_png = public_dir / "brand" / "atelier-noire-logo.png"
        if logo_png.exists():
            jobs.append((logo_png, logo_png.with_suffix(".webp"), 720, 90))

        mood_png = public_dir / "brand" / "floral-mood-reference.png"
        if mood_png.exists():
            jobs.append((mood_png, mood_png.with_suffix(".webp"), 1100, 84))

    decor_dir = ROOT / "apps" / "storefront" / "public" / "images" / "decor"
    if decor_dir.exists():
        for p in sorted(decor_dir.glob("*.png")):
            max_w = 760 if p.name == "09_right_top_hanging_vine.png" else 900
            jobs.append((p, p.with_suffix(".webp"), max_w, 84))

    petals_dir = ROOT / "apps" / "storefront" / "public" / "images" / "petals"
    if petals_dir.exists():
        for p in sorted(petals_dir.glob("*.png")):
            jobs.append((p, p.with_suffix(".webp"), 160, 84))

    botanical_dir = ROOT / "apps" / "storefront" / "public" / "images" / "botanical"
    if botanical_dir.exists():
        for p in sorted(botanical_dir.glob("*.png")):
            jobs.append((p, p.with_suffix(".webp"), 480, 84))

    total_before = 0
    total_after = 0
    for src, dst, max_w, q in jobs:
        before, after = convert_image(src, dst, max_w, q)
        total_before += before
        total_after += after
        print(
            f"{src.relative_to(ROOT)} -> {dst.name}: {before/1024:.1f} KB -> {after/1024:.1f} KB"
        )

    print(
        f"TOTAL: {total_before/1024:.1f} KB -> {total_after/1024:.1f} KB ({(1 - total_after / max(1, total_before)) * 100:.1f}% reduction)"
    )


if __name__ == "__main__":
    main()
