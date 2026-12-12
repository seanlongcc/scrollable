import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const) {
  blocked.addSubnet(network, prefix);
}
blocked.addAddress("168.63.129.16"); // Azure platform virtual IP.
blocked.addSubnet("2001::", 23, "ipv6");
blocked.addSubnet("2001:db8::", 32, "ipv6");
blocked.addSubnet("2002::", 16, "ipv6");

const globalUnicast = new BlockList();
globalUnicast.addSubnet("2000::", 3, "ipv6");

export class BlockedUrlError extends Error {
  constructor(message = "url_source_requires_public_host") {
    super(message);
  }
}

function isPublicAddress(address: string) {
  if (isIP(address) === 4) return !blocked.check(address);
  return (
    globalUnicast.check(address, "ipv6") && !blocked.check(address, "ipv6")
  );
}

export function publicHostname(url: URL) {
  const host = url.hostname.replace(/^\[|\]$|\.+$/g, "");
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  ) {
    throw new BlockedUrlError();
  }
  if (isIP(host)) {
    if (!isPublicAddress(host)) throw new BlockedUrlError();
  } else if (
    !host.includes(".") ||
    /\.(localhost|local|internal|home\.arpa)$/.test(host)
  ) {
    throw new BlockedUrlError();
  }

  return host;
}

export async function lookupPublicHost(host: string) {
  const addresses = await lookup(host, { all: true });
  if (
    !addresses.length ||
    addresses.some(({ address }) => !isPublicAddress(address))
  ) {
    throw new BlockedUrlError();
  }
  return addresses;
}

export async function checkPublicUrl(url: URL) {
  const host = publicHostname(url);
  if (isIP(host)) return;

  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      lookupPublicHost(host),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error("url_source_lookup_failed")),
          5000,
        );
      }),
    ]);
  } catch (error) {
    if (error instanceof BlockedUrlError) throw error;
    throw new Error("url_source_lookup_failed");
  } finally {
    clearTimeout(timeout);
  }
}
