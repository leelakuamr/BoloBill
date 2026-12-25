export const emptyService = {
  name: "",
  teluguName: "",
  price: "",
  duration: "",
  description: "",
  staff: "",
  rewardEligible: false,
  archived: false,
};

export function getServices(shopId) {
  const key = `bolobill_services_${shopId}`;

  return JSON.parse(
    localStorage.getItem(key) || "[]"
  );
}

export function saveServices(shopId, services) {
  localStorage.setItem(
    `bolobill_services_${shopId}`,
    JSON.stringify(services)
  );
}