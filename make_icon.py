import os
from PIL import Image, ImageDraw, ImageFont

os.makedirs("assets", exist_ok=True)
S = 1024
img = Image.new("RGBA", (S, S), "#0b0e17")
draw = ImageDraw.Draw(img)

for y in range(S):
    r = int(20 + (y / S) * 45)
    g = int(18 + (y / S) * 20)
    b = int(48 + (y / S) * 90)
    draw.line([(0, y), (S, y)], fill=(r, g, b, 255))

colors = ["#ff4757", "#1e90ff", "#2ed573", "#ffa502"]
coords = [(160, 160, 480, 480), (544, 160, 864, 480), (160, 544, 480, 864), (544, 544, 864, 864)]
for c, box in zip(colors, coords):
    draw.rounded_rectangle(box, radius=72, fill=c, outline="#ffffff", width=10)

draw.line([(320, 320), (704, 320), (320, 704), (704, 704)], fill="#ffffff", width=36)
for cx, cy in [(320, 320), (704, 320), (320, 704), (704, 704)]:
    draw.ellipse((cx - 32, cy - 32, cx + 32, cy + 32), fill="#ffffff")

img.save("assets/icon.png")
img.save("icon.png")
print("Premium Icon Created!")
