// ===== SETTINGS (edit these) =====

// Your Messenger link, for example: "https://m.me/yourpage"
const ORDER_LINK = "";

// Your jar sizes and the text shown for each one
const SIZES = [
  { ml: 85, price: 100, note: "The starter jar. Easy to carry and easy to gift." },
  { ml: 100, price: 125, note: "The everyday jar for the family table." },
  { ml: 180, price: 150, note: "The big jar, for people who put it on everything." },
];

// ===== HELPERS =====
const find = (selector) => document.querySelector(selector);
const findAll = (selector) => [...document.querySelectorAll(selector)];

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canAnimate = Boolean(window.gsap) && !reducedMotion;

let selected = 0; // which size is chosen
let quantity = 1;
const counter = { value: SIZES[0].ml };
const priceCounter = { value: SIZES[0].price };

// ===== MOVING TEXT STRIP =====
const flavorLine = "<span>Spicy <i>✦</i> Aromatic <i>✦</i> <b>Delicious</b> <i>✦</i></span>";
find("#mq").innerHTML = `${flavorLine.repeat(3)}${flavorLine.repeat(3)}`;
findAll("#mq > span").forEach((group) => group.setAttribute("aria-hidden", "true"));

// ===== ORDER MESSAGE =====
function updateOrder() {
  find("#qty").textContent = quantity;
  find("#total").textContent = formatPeso(SIZES[selected].price * quantity);
}

function formatPeso(amount) {
  return `₱${amount.toLocaleString("en-PH")}`;
}

function mapUrls(query) {
  const encodedQuery = encodeURIComponent(query);
  return {
    embed: `https://maps.google.com/maps?q=${encodedQuery}&z=16&output=embed`,
    page: `https://maps.google.com/?q=${encodedQuery}`,
  };
}

function showMap(query) {
  const urls = mapUrls(query);
  find("#map").src = urls.embed;
  find("#open-map").href = urls.page;
}

let locationCoordinates = null;
let mapTimer;

function updateMapFromAddress() {
  const address = find("#address").value.trim();
  clearTimeout(mapTimer);
  if (!address) {
    if (!locationCoordinates) showMap("Philippines");
    return;
  }

  mapTimer = setTimeout(() => showMap(address), 450);
}

function buildOrderMessage() {
  const fullName = find("#full-name").value.trim();
  const email = find("#email").value.trim();
  const phone = find("#phone").value.trim();
  const address = find("#address").value.trim();
  const mapQuery = locationCoordinates ? locationCoordinates.join(",") : address;
  const mapLink = mapUrls(mapQuery).page;

  return [
    "Hi jxmeschilly! I’d like to place an order:",
    `Order: ${quantity} × ${SIZES[selected].ml}ml Chilly Garlic Oil`,
    `Price per jar: ${formatPeso(SIZES[selected].price)}`,
    `Total: ${formatPeso(SIZES[selected].price * quantity)}`,
    `Full name: ${fullName}`,
    `Email address: ${email}`,
    phone ? `Phone number: ${phone}` : null,
    `Delivery country: ${find("#delivery-country").value}`,
    `Delivery address: ${address}`,
    `Google Maps: ${mapLink}`,
  ]
    .filter(Boolean)
    .join("\n");
}

// ===== SIZE BUTTONS =====
function showNumber() {
  find("#ml").textContent = Math.round(counter.value);
}

function showPrice() {
  find("#unit-price").textContent = formatPeso(Math.round(priceCounter.value));
}

function chooseSize(index) {
  selected = index;

  findAll(".size").forEach((button, i) => button.setAttribute("aria-pressed", i === index));
  findAll(".jar").forEach((jar, i) => jar.classList.toggle("on", i === index));

  find("#note").textContent = SIZES[index].note;
  find("#glow").style.transform = `scale(${0.85 + index * 0.2})`;

  // count the number up or down
  if (canAnimate) {
    gsap.to(counter, { value: SIZES[index].ml, duration: 0.7, onUpdate: showNumber, overwrite: "auto" });
    gsap.to(priceCounter, {
      value: SIZES[index].price,
      duration: 0.7,
      onUpdate: showPrice,
      overwrite: "auto",
    });
  } else {
    counter.value = SIZES[index].ml;
    priceCounter.value = SIZES[index].price;
    showNumber();
    showPrice();
  }

  updateOrder();
}

findAll(".size").forEach((button, index) => {
  button.onclick = () => chooseSize(index);
});

// ===== QUANTITY AND COPY =====
find("#less").onclick = () => {
  quantity = Math.max(1, quantity - 1);
  updateOrder();
};

find("#more").onclick = () => {
  quantity += 1;
  updateOrder();
};

find("#continue").onclick = () => {
  find("#send").classList.add("!hidden");
  find("#msg").hidden = true;
  find("#msg").textContent = "";
  find("#privacy-consent").checked = false;
  find("#checkout").hidden = false;
  find("#continue").hidden = true;
  const savedAddress = find("#address").value.trim();
  showMap(locationCoordinates ? locationCoordinates.join(",") : savedAddress || "Philippines");
  find("#checkout").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  find("#full-name").focus({ preventScroll: true });
};

find("#continue-shopping").onclick = () => {
  find("#thank-you-dialog").close();
  window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
};

find("#address").addEventListener("input", () => {
  locationCoordinates = null;
  find("#location-status").textContent = "";
  updateMapFromAddress();
});

find("#locate").onclick = () => {
  const status = find("#location-status");
  if (!navigator.geolocation) {
    status.textContent = "Location is not available in this browser. Enter the delivery address above.";
    return;
  }

  status.textContent = "Getting your current location…";
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      locationCoordinates = [coords.latitude, coords.longitude];
      clearTimeout(mapTimer);
      showMap(locationCoordinates.join(","));
      status.textContent = "Location shown on the map. Please enter your street address above too.";
    },
    () => {
      status.textContent = "Could not get your location. Allow location access or enter the address above.";
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
  );
};

find("#checkout").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!find("#checkout").reportValidity()) return;

  const message = buildOrderMessage();
  find("#msg").textContent = message;
  find("#msg").hidden = false;

  let copied = false;
  try {
    await navigator.clipboard.writeText(message);
    copied = true;
  } catch (error) {
    copied = false;
  }

  find("#thank-you-message").textContent = copied
    ? "Your order message is ready and copied. Paste it into your chat to send."
    : "Your order message is ready. Press and hold the message below to copy it.";
  find("#thank-you-order").textContent = message;
  find("#thank-you-order").hidden = copied;

  if (ORDER_LINK) {
    find("#send").href = ORDER_LINK;
    find("#send").classList.remove("!hidden");
  }

  find("#checkout").hidden = true;
  find("#continue").hidden = false;
  find("#thank-you-dialog").showModal();
});

updateOrder();

// ===== SCROLL AND ENTRANCE ANIMATIONS =====
if (canAnimate) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.from(".rise", {
    y: 60,
    opacity: 0,
    duration: 1.2,
    stagger: 0.15,
    delay: 0.3,
    ease: "power4.out",
  });

  gsap.from("#sizes h2", {
    clipPath: "inset(0 100% 0 0)",
    duration: 1.2,
    scrollTrigger: { trigger: "#sizes", start: "top 70%" },
  });
}

// ===== FLOATING EMBERS =====
if (!reducedMotion) {
  const canvas = find("#embers");
  const brush = canvas.getContext("2d");

  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  };
  resize();
  addEventListener("resize", resize);

  const embers = Array.from({ length: innerWidth < 700 ? 28 : 60 }, () => ({
    x: Math.random(),
    y: Math.random(),
    radius: Math.random() * 2 + 0.6,
    speed: Math.random() * 0.0015 + 0.0004,
  }));

  function draw(time) {
    brush.clearRect(0, 0, canvas.width, canvas.height);

    for (const ember of embers) {
      ember.y -= ember.speed;
      if (ember.y < 0) {
        ember.y = 1;
        ember.x = Math.random();
      }

      const sway = Math.sin(time / 900 + ember.radius * 9) * 12;
      brush.fillStyle = `rgba(255, ${Math.floor(90 + ember.radius * 50)}, 30, ${ember.y * 0.8})`;
      brush.beginPath();
      brush.arc(
        ember.x * canvas.width + sway,
        ember.y * canvas.height,
        ember.radius,
        0,
        Math.PI * 2,
      );
      brush.fill();
    }

    requestAnimationFrame(draw);
  }

  draw(0);
}

// ===== MOTION EFFECTS =====
;(() => {
  const stage = document.querySelector("#stage");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const src = (n) => `Assests/fx/${n}.webp`;
  // [image, left %, top %, width %, depth, layer, blur px]
  const pieces = [
    ["leaf_01",6,8,14,12,1,2], ["leaf_02",80,58,16,14,1,2],
    ["chili_long",1,20,36,30,2,0], ["chili_right",66,10,30,26,2,0],
    ["garlic_bulb",3,64,31,40,4,0], ["clove_front",70,73,24,50,4,0],
    ["chili_half",73,38,18,36,4,0], ["clove_left",24,4,13,22,2,1],
    ["chili_middle",38,84,16,60,5,0], ["seed_01",18,49,6,70,5,0],
    ["flake_01",61,3,8,45,2,0], ["flake_02",86,28,7,75,5,2],
    ["flake_03",12,87,9,85,5,3], ["seed_02",90,68,6,65,5,1],
    ["flake_04",45,9,5,20,1,1], ["skin_center",58,88,9,55,5,1],
  ];
  pieces.forEach(([name, x, y, w, d, z, blur], i) => {
    const el = document.createElement("div");
    el.className = "p";
    el.style.cssText = `left:${x}%;top:${y}%;width:${w}%;z-index:${z};--d:${d};--t:${3 + (i % 5) * 0.6}s;filter:blur(${blur}px)`;
    el.innerHTML = `<i><img src="${src(name)}" alt=""></i>`;
    stage.append(el);
    // burst outward from behind the jar
    if (window.gsap && !still)
      gsap.from(el.firstChild, {
        x: () => (stage.clientWidth * (50 - x - w / 2)) / 100,
        y: () => (stage.clientHeight * (50 - y - w / 2)) / 100,
        scale: 0.2, rotation: i % 2 ? 200 : -200, opacity: 0,
        duration: 1.8, delay: 0.7 + i * 0.03, ease: "expo.out",
      });
  });
  if (still) return;

  if (window.gsap) {
    gsap.from(".jarbox", { y: -120, opacity: 0, duration: 1.4, ease: "back.out(1.4)" });
    // the scene opens up as you scroll away
    gsap.to(".p i", {
      yPercent: (i) => -30 - (i % 4) * 35, ease: "none", immediateRender: false,
      scrollTrigger: { trigger: "#top", start: "top top", end: "bottom top", scrub: 1 },
    });
  }
  // mouse on laptop, finger on phone
  addEventListener("pointermove", (e) => {
    stage.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3));
    stage.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3));
  }, { passive: true });
})();

// ===== INGREDIENT EXPLOSION (scroll to control it) =====
;(() => {
  const box = document.querySelector("#burstfx");
  // [image, x %, y %, size (vmax), blur px]
  const bits = [
    ["chili_long",14,24,30,0], ["garlic_bulb",86,76,23,0], ["chili_right",86,20,21,0],
    ["clove_front",13,74,18,0], ["chili_half",73,48,9,0], ["clove_left",27,49,7,1],
    ["chili_middle",32,88,10,0], ["chili_tail",66,10,11,1], ["leaf_01",96,50,8,3],
    ["leaf_02",3,48,10,5], ["clove_top",40,9,7,0], ["clove_bottom",63,90,8,1],
    ["ring_torn_top",22,11,5,0], ["skin_center",78,91,6,2], ["flake_01",30,30,3,0],
    ["flake_02",70,28,4,0], ["flake_03",25,66,3,1], ["flake_04",76,64,3,0],
    ["seed_01",55,15,3,0], ["seed_02",45,93,3,0], ["flake_01",92,92,11,7], ["flake_02",6,6,10,7],
  ];
  const els = bits.map(([name, x, y, size, blur], i) => {
    const el = document.createElement("div");
    el.className = "bit";
    el.style.cssText = `left:${x}%;top:${y}%;width:${size}vmax;filter:blur(${blur}px);--t:${3 + (i % 4) * 0.7}s`;
    el.innerHTML = `<i><img src="Assests/fx/${name}.webp" alt=""></i>`;
    box.append(el);
    return el.firstChild;
  });
  if (!window.gsap || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // plays by itself as soon as the section comes into view
  const tl = gsap.timeline({
    scrollTrigger: { trigger: "#inside", start: "top 75%", once: true },
  });
  tl.from(els, {
    x: (i) => ((50 - bits[i][1]) / 100) * box.clientWidth,
    y: (i) => ((50 - bits[i][2]) / 100) * box.clientHeight,
    scale: 0.1, opacity: 0, rotation: (i) => (i % 2 ? 260 : -260),
    duration: 1.4, ease: "power3.out",
  }, 0)
    .from(".inside-copy h2", { y: 40, opacity: 0, duration: 0.6 }, 0)
    .from(".inside-copy li", { x: -50, opacity: 0, stagger: 0.15, duration: 0.5, ease: "power3.out" }, 0.2);
})();

// ===== EXTRA MOTION =====
// Text is visible by default; GSAP only animates it in, so nothing stays blank if the CDN fails.
if (canAnimate) {
  const reveal = (targets, trigger, vars) =>
    gsap.from(targets, {
      autoAlpha: 0, y: 40, duration: 0.8, stagger: 0.08, ease: "power3.out",
      scrollTrigger: { trigger, start: "top 80%", once: true }, ...vars,
    });
  reveal("#order > h2, #order > p, #order > div, #continue", "#order", { clearProps: "transform,opacity,visibility" });
  reveal("footer > *", "footer", { scrollTrigger: { trigger: "footer", start: "top bottom", once: true } });

  gsap.to("#progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });
  gsap.to("h1", { yPercent: -18, ease: "none", scrollTrigger: { trigger: "#top", start: "top top", end: "bottom top", scrub: true } });
  gsap.fromTo(".flavor-strip", { rotate: -2 }, { rotate: 2, ease: "none", scrollTrigger: { trigger: ".flavor-strip", scrub: true } });

  // little "pop" when the size or quantity changes
  const pop = (el) => gsap.fromTo(el, { scale: 1.18 }, { scale: 1, duration: 0.35, ease: "back.out(2)", overwrite: true });
  findAll(".size").forEach((b) => b.addEventListener("click", () => pop(find("#unit-price").parentElement)));
  ["#less", "#more"].forEach((id) => find(id).addEventListener("click", () => pop("#qty")));
}
