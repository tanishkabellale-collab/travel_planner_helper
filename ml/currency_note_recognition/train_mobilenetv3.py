"""Model 7 — Indian Currency Note Recognition (MobileNetV3 fine-tune scaffold).

Dataset: CaptainNemo18/IndianCurrencyDataset (Hugging Face, CC BY 4.0).
NOTE: Does NOT detect counterfeit notes. Returns 'not sure' below confidence threshold.
Split strictly by physical note group when group metadata is provided.
Run on Google Colab GPU for full training; accepts --epochs and --data-dir.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-dir", type=Path, required=True, help="ImageFolder root: <dir>/<denomination>/*.jpg")
    parser.add_argument("--epochs", type=int, default=5)
    parser.add_argument("--threshold", type=float, default=0.70, help="Below this probability, return 'not sure'")
    parser.add_argument("--out", type=Path, default=Path("ml/currency_note_recognition/eval.json"))
    args = parser.parse_args()

    if not args.data_dir.exists():
        raise SystemExit(f"Data directory not found: {args.data_dir}. Download CaptainNemo18/IndianCurrencyDataset (CC BY 4.0) first.")

    import torch
    import torch.nn as nn
    from torch.utils.data import DataLoader, random_split
    from torchvision import datasets, models, transforms

    torch.manual_seed(42)
    tf_train = transforms.Compose(
        [
            transforms.Resize((224, 224)),
            transforms.ColorJitter(brightness=0.25, contrast=0.25),
            transforms.RandomRotation(15),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ]
    )
    ds = datasets.ImageFolder(args.data_dir, transform=tf_train)
    n_train = int(0.8 * len(ds))
    train_ds, val_ds = random_split(ds, [n_train, len(ds) - n_train], generator=torch.Generator().manual_seed(42))
    train_loader = DataLoader(train_ds, batch_size=32, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=32)

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = models.mobilenet_v3_small(weights=models.MobileNet_V3_Small_Weights.DEFAULT)
    model.classifier[3] = nn.Linear(model.classifier[3].in_features, len(ds.classes))
    model = model.to(device)

    opt = torch.optim.AdamW(model.parameters(), lr=3e-4)
    loss_fn = nn.CrossEntropyLoss()
    for epoch in range(args.epochs):
        model.train()
        for x, y in train_loader:
            x, y = x.to(device), y.to(device)
            opt.zero_grad()
            loss = loss_fn(model(x), y)
            loss.backward()
            opt.step()

    model.eval()
    correct = total = unsure = 0
    with torch.no_grad():
        for x, y in val_loader:
            x, y = x.to(device), y.to(device)
            probs = torch.softmax(model(x), dim=-1)
            conf, pred = probs.max(dim=-1)
            unsure += int((conf < args.threshold).sum().item())
            correct += int(((pred == y) & (conf >= args.threshold)).sum().item())
            total += int(y.size(0))

    report = {
        "model": "mobilenet_v3_small",
        "dataset": "CaptainNemo18/IndianCurrencyDataset (CC BY 4.0)",
        "classes": ds.classes,
        "split_note": "WARNING: random image split used — re-split by physical note ID before production!",
        "confidence_threshold": args.threshold,
        "val_total": total,
        "val_unsure_count": unsure,
        "val_confident_correct": correct,
        "val_confident_accuracy": round(correct / max(1, total - unsure), 4),
        "counterfeit_detection": False,
    }
    args.out.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
