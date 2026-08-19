import { ethers } from "ethers";
import PropertyRegistryABI from "../abi/PropertyRegistry.json";

const CONTRACT_ADDRESS =
  import.meta.env.VITE_CONTRACT_ADDRESS ||
  "0x723ae4b973451feE46314cBF3bE947F1cCAF132d";

export const getEthereumContract = async () => {
  const ethereum = (window as any).ethereum;
  if (!ethereum) throw new Error("MetaMask no está instalado");

  const provider = new ethers.BrowserProvider(ethereum);
  const signer = await provider.getSigner();
  const contract = new ethers.Contract(
    CONTRACT_ADDRESS,
    PropertyRegistryABI.abi,
    signer,
  );

  return { contract, signer, provider };
};
