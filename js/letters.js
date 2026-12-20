/* =========================================================
   LETTERS IN THE MAILBOX
   Newest goes at the TOP. To add a new letter:
     1) save it as a 1200 × 1600 image in assets/letters/
     2) add a line at the top of the list below with a new id
   A flower letter (kind: "flower") has a card image plus two tulip
   cells (eyes open + eyes closed) instead of one letter image.
   Maya's badge counts every letter she hasn't opened yet
   (remembered on each phone/computer separately).
   ========================================================= */
window.LETTERS = [
  { id: "letter-6", date: "Dec 20", title: "Wildwood movie Invitation", image: "assets/letters/letter-6.jpg", w: 1538, h: 1039, glow: true,
    thumb: "assets/letters/letter-6-thumb.jpg" },
  { id: "letter-5", date: "Dec 15", title: "a letter and a photo", image: "assets/letters/letter-5.png", w: 1248, h: 712,
    photo: "assets/letters/letter-5-photo.jpg", pw: 1619, ph: 1080, photoAlt: "Billy making a heart with his hands" },
  { id: "letter-4", date: "Dec 10", title: "a mini letter", image: "assets/letters/letter-4.jpg", mini: true, w: 926, h: 692 },
  /* a flower letter: the tulip (2 cells so it blinks) and a card */
  { id: "letter-3", kind: "flower", date: "Dec 1", title: "a flower for maya",
    card: "assets/letters/letter-3-card-2.jpg",
    flower: "assets/letters/letter-3-tulip.png", flowerBlink: "assets/letters/letter-3-tulip-blink.png",
    head: "assets/letters/letter-3-head.png", headBlink: "assets/letters/letter-3-head-blink.png" },
  { id: "letter-2", date: "Nov 28", title: "dear princess maya", image: "assets/letters/letter-2.jpg" },
  { id: "letter-1", date: "Oct 25", title: "the first letter",   image: "assets/letters/letter-1.jpg" }
];

/* letters she had already read before the mailbox existed,
   so they start out in "previous mail" instead of as new */
window.LETTERS_ALREADY_READ = ["letter-1"];
