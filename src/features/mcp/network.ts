/** The groups of an IPv6 address that name a network. One subscriber owns every address in it. */
const NETWORK_GROUPS = 4;
const ALL_GROUPS = 8;

const groupsOf = (text: string) => (text === "" ? [] : text.split(":"));

/** What to count calls by: an IPv4 address, or the /64 network of an IPv6 one. */
export function networkOf(address: string) {
  if (!address.includes(":")) return address;
  const [start, end] = address.toLowerCase().split("::").map(groupsOf);
  const groups =
    end === undefined
      ? start
      : [...start, ...Array(ALL_GROUPS - start.length - end.length).fill("0"), ...end];
  return groups.slice(0, NETWORK_GROUPS).join(":");
}
