/** Login screen content shared by the website and the app, so both stay identical. */

export const COPY = {
  tagline: "Explore Everywhere. Travel Smarter.",
  signInTitle: "Welcome Back",
  signInText: "Login to plan, save and manage your trips across India.",
  signUpTitle: "Create Account",
  signUpText: "Free. Your trip plan opens right after this.",
  otpTitle: "Login with OTP",
  otpText: "We will text a one-time code to your mobile number.",
};

/**
 * [label, 24x24 stroke path, description, focusX, focusY]. The first six show on wide screens; tablets
 * show all eight. The focus (percent of the photo) is where the camera glides while the feature is active.
 */
export const FEATURES: [string, string, string, number, number][] = [
  ["Route Planner", "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M8 17h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8", "Day-by-day route with drive times and breaks.", 30, 62],
  ["Trip Budget", "M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11 M16 13.5h.01", "Budget, balanced and premium costs side by side.", 70, 55],
  ["Travel Safety", "M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z M8.5 12l2.5 2.5 4.5-5", "Night-driving limits, permits and nearby hospitals.", 45, 35],
  ["Hotels & Stays", "M3 19V6 M3 15h18v4 M21 15v-3a3 3 0 0 0-3-3h-7v6 M7 12.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z", "Places to sleep and eat along the way.", 72, 40],
  ["Tourist Attractions", "M4 8h3l2-3h6l2 3h3v11H4z M12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z", "Sights worth stopping for, with time to enjoy them.", 40, 45],
  ["Adventure Activities", "M2 20l7-12 4 7 3-4 6 9z M16 7a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2z", "Treks, rafting and more, matched to your destination.", 58, 65],
  ["Fuel & EV Stations", "M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16 M3 21h13 M7 8h5 M14 11h2a2 2 0 0 1 2 2v3a1.5 1.5 0 0 0 3 0V9l-3-3", "Know where to fill up or charge before you run low.", 28, 48],
  ["Govt & Private Transport", "M5 17V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11z M5 11h14 M8 20v-3 M16 20v-3 M8.5 14h.01 M15.5 14h.01", "Compare buses, trains, cabs and self-drive.", 65, 68],
];

export const FIELD_ICONS = {
  mail: "M4 6h16v12H4z M4 7l8 6 8-6",
  lock: "M6 11h12v9H6z M9 11V8a3 3 0 0 1 6 0v3",
  eye: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  eyeOff: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M4 4l16 16",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7",
  phone: "M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z M11 18h2",
  check: "M5 12l5 5 9-10",
};

/** Filled 24x24 marks for the social buttons: [path, colour]. */
export const GOOGLE_MARK: [string, string][] = [
  ["M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.8h3.6c2.1-1.9 3.3-4.8 3.3-8.2z", "#4285F4"],
  ["M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z", "#34A853"],
  ["M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8z", "#FBBC05"],
  ["M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.700 7.3 9.100 5.400 12 5.4z", "#EA4335"],
];
export const APPLE_MARK = "M17.05 12.7c0-2.7 2.2-4 2.3-4.1-1.3-1.8-3.2-2.100-3.9-2.100-1.700-.200-3.200 1-4.100 1-.800 0-2.100-1-3.500-.900-1.800 0-3.500 1-4.400 2.700-1.900 3.300-.500 8.100 1.300 10.800.900 1.300 2 2.700 3.400 2.700 1.400-.100 1.900-.900 3.500-.900s2.100.900 3.600.900c1.500 0 2.400-1.300 3.300-2.600 1-1.500 1.500-3 1.500-3.100-.100 0-3-1.100-3-4.400zM14.400 4.700c.700-.900 1.200-2.100 1.100-3.300-1 0-2.300.700-3 1.500-.700.800-1.300 2-1.100 3.200 1.100.100 2.300-.600 3-1.400z";

/** Indian monuments (gopuram, India Gate, Qutub Minar, Taj Mahal, Charminar, Hawa Mahal) on a 600x84 canvas. */
export const SKYLINE =
  "M0 80h600v4H0z " +
  "M2 80V70c0-7 10-7 10 0v-3c2-8 13-6 12 2v11z " +
  "M32 80V62h5V50h5V39h5V30h5v-8h3v-6h2v6h2v-6h2v6h3v8h5v9h5v11h5v12h5v18H64V68h-9v12z " +
  "M112 80V36h-4v-6h6v-7h8v-5h32v5h8v7h6v6h-4v44h-15V58c0-14-22-14-22 0v22z " +
  "M195 80l6-40h-3v-3h4l3-22h-2v-3h3V6h2v6h3v3h-2l3 22h4v3h-3l6 40z " +
  "M246 80V30h-3v-3h3c0-5 4-6 5-10 1 4 5 5 5 10h3v3h-3v50z " +
  "M266 80V56h6c-5-8 2-12 6-17 4 5 11 9 6 17h6v-6h8c-8-8-9-13-9-18 0-11 12-13 16-25 4 12 16 14 16 25 0 5-1 10-9 18h8v6h6c-5-8 2-12 6-17 4 5 11 9 6 17h6v24h-28V68c0-13-16-13-16 0v12z " +
  "M346 80V30h-3v-3h3c0-5 4-6 5-10 1 4 5 5 5 10h3v3h-3v50z " +
  "M388 80V28h-2c0-6 5-7 7-12 2 5 7 6 7 12h-2v14h8v-6h6c0-6 6-7 8-11 2 4 8 5 8 11h6v6h8V28h-2c0-6 5-7 7-12 2 5 7 6 7 12h-2v52h-10V56h-6v24h-9V66c0-10-14-10-14 0v14h-9V56h-6v24z " +
  "M480 80V60h10v-8c0-8 12-8 12 0v-8h8v-9c0-9 14-9 14 0v-5c0-12 18-12 18 0v5c0-9 14-9 14 0v9h8v8c0-8 12-8 12 0v8h10v20h-44V68c0-8-18-8-18 0v12z " +
  "M592 80V68c-8-2-7-16 2-16s10 14 2 16v12z";

export const PHOTO_CREDIT = {
  text: "Photo: Timothy A. Gonsalves, CC BY-SA 4.0, cropped",
  url: "https://commons.wikimedia.org/wiki/File:SE_Morning_View_Sheikalmudi_Feb26_A7CR_10377.jpg",
};
