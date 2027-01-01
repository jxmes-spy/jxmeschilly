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

// ===== MOVING TEXT STRIP =====
const flavorLine = "<span>Spicy <i>✦</i> Aromatic <i>✦</i> <b>Delicious</b> <i>✦</i></span>";
find("#mq").innerHTML = `${flavorLine.repeat(3)}${flavorLine.repeat(3)}`;
findAll("#mq > span").forEach((group) => group.setAttribute("aria-hidden", "true"));

// ===== ORDER MESSAGE =====
function updateOrder() {
  find("#qty").textContent = quantity;
  find("#unit-price").textContent = `${formatPeso(SIZES[selected].price)} per jar`;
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

function chooseSize(index) {
  selected = index;

  findAll(".size").forEach((button, i) => button.setAttribute("aria-pressed", i === index));
  findAll(".jar").forEach((jar, i) => jar.classList.toggle("on", i === index));

  find("#note").textContent = SIZES[index].note;
  find("#glow").style.transform = `scale(${0.85 + index * 0.2})`;

  // count the number up or down
  if (canAnimate) {
    gsap.to(counter, { value: SIZES[index].ml, duration: 0.7, onUpdate: showNumber });
  } else {
    counter.value = SIZES[index].ml;
    showNumber();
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

  gsap.from("#hero", { scale: 1.5, opacity: 0, duration: 1.8, ease: "expo.out" });
  gsap.from(".rise", {
    y: 60,
    opacity: 0,
    duration: 1.2,
    stagger: 0.15,
    delay: 0.3,
    ease: "power4.out",
  });

  gsap.fromTo(
    "#burst",
    { scale: 1 },
    { scale: 1.25, ease: "none", scrollTrigger: { trigger: "#inside", scrub: 1 } },
  );

  gsap.from("#sizes h2", {
    clipPath: "inset(0 100% 0 0)",
    duration: 1.2,
    scrollTrigger: { trigger: "#sizes", start: "top 70%" },
  });

  // top photo follows the mouse
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    gsap.to("#hero", {
      x: (event.clientX / innerWidth - 0.5) * 30,
      y: (event.clientY / innerHeight - 0.5) * 20,
      duration: 1,
    });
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
