import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";

// Ed25519 por nó (evolução do HMAC legado). A mensagem assinada amarra o remetente ao hash:
// "WATP-ED25519-V1\n" + remetente + "\n" + hash. É o mesmo formato do recibo do nó em https://watp.wortic.com/api/v1/node.
const PREFIXO = "ed25519=";
const PKCS8_SEMENTE = Buffer.from("302e020100300506032b657004220420", "hex");
const SPKI_PUBLICA = Buffer.from("302a300506032b6570032100", "hex");

export function ed25519Mensagem(remetente: string, hash: string): Buffer {
  return Buffer.from(`WATP-ED25519-V1\n${remetente}\n${hash}`, "utf8");
}

export function signNodeEd25519(semente: Uint8Array, remetente: string, hash: string): string {
  if (semente.length !== 32) {
    throw new Error("a semente Ed25519 tem 32 bytes");
  }
  const chave = createPrivateKey({
    key: Buffer.concat([PKCS8_SEMENTE, Buffer.from(semente)]),
    format: "der",
    type: "pkcs8",
  });
  return PREFIXO + sign(null, ed25519Mensagem(remetente, hash), chave).toString("hex");
}

export function verifyNodeEd25519(pub: Uint8Array, remetente: string, hash: string, assinatura: string): boolean {
  if (pub.length !== 32 || !assinatura.startsWith(PREFIXO)) {
    return false;
  }
  const hex = assinatura.slice(PREFIXO.length);
  if (!/^[0-9a-f]{128}$/.test(hex)) {
    return false;
  }
  const chave = createPublicKey({
    key: Buffer.concat([SPKI_PUBLICA, Buffer.from(pub)]),
    format: "der",
    type: "spki",
  });
  return verify(null, ed25519Mensagem(remetente, hash), chave, Buffer.from(hex, "hex"));
}
