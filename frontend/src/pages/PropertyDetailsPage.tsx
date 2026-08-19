import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ethers } from "ethers";
import { toast } from "sonner";
import { getEthereumContract } from "../services/web3Service";
import Navbar from "../components/common/Navbar";
import SimpleFooter from "../components/common/SimpleFooter";
import LoadingState from "../components/common/LoadingState";
import PropertyBreadcrumb from "../components/property-details/PropertyBreadcrumb";
import PropertyHeroImage from "../components/property-details/PropertyHeroImage";
import PropertyHeader from "../components/property-details/PropertyHeader";
import PropertyAbout from "../components/property-details/PropertyAbout";
import PropertyAmenities from "../components/property-details/PropertyAmenities";
import PropertyLocation from "../components/property-details/PropertyLocation";
import ScheduleViewingCard from "../components/property-details/ScheduleViewingCard";
import { propertiesAPI } from "../services/api";
import { useSEO } from "../hooks/useSEO";
import StructuredData from "../components/common/StructuredData";
import { formatPrice } from "../utils/formatPrice";
import { mockProperties } from "../data/mockProperties";

interface PropertyData {
  _id: string;
  title: string;
  location: string;
  price: number;
  image: string[];
  beds: number;
  baths: number;
  sqm: number;
  type: string;
  availability: string;
  description: string;
  amenities: string[];
  phone: string;
  googleMapLink?: string;
}

const PropertyDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<PropertyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Web3 state
  const [account, setAccount] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [propertyId, setPropertyId] = useState("1");
  const [newOwner, setNewOwner] = useState("");
  const [onChainProperty, setOnChainProperty] = useState<{
    id: string;
    propertyAddress: string;
    owner: string;
    price: string;
  } | null>(null);

  // Connect wallet
  const connectWallet = async () => {
    const ethereum = (window as any).ethereum;
    try {
      if (!ethereum) {
        toast.error("Please install MetaMask to connect your wallet.");
        return;
      }
      const accounts = await ethereum.request({
        method: "eth_requestAccounts",
      });
      setAccount(accounts[0]);
    } catch (err) {
      console.error("Error connecting wallet:", err);
      toast.error("Unable to connect your wallet.");
    }
  };

  // Register property on the blockchain
  const handleRegisterOnChain = async () => {
    if (!property) return;
    try {
      setIsProcessing(true);
      const { contract } = await getEthereumContract();

      const priceInWei = ethers.parseEther(property.price.toString());

      const tx = await contract.registerProperty(property.location, priceInWei);

      console.log("Transaction submitted:", tx.hash);
      await tx.wait();
      setTxHash(tx.hash);
      toast.success("Property successfully registered on the blockchain!");
    } catch (err: any) {
      console.error("Transaction failed:", err);
      toast.error(
        err?.reason || err?.message || "Error interacting with the contract",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const getValidatedPropertyId = () => {
    if (!/^\d+$/.test(propertyId) || BigInt(propertyId) < 1n) {
      toast.error("Enter a valid property ID.");
      return null;
    }
    return BigInt(propertyId);
  };

  const handleGetProperty = async () => {
    const validatedId = getValidatedPropertyId();
    if (validatedId === null) return;

    try {
      setIsProcessing(true);
      const { contract } = await getEthereumContract();
      const result = await contract.getProperty(validatedId);

      setOnChainProperty({
        id: result.id.toString(),
        propertyAddress: result.propertyAddress,
        owner: result.owner,
        price: ethers.formatEther(result.price),
      });
      toast.success("On-chain property loaded successfully.");
    } catch (err: any) {
      console.error("Failed to load on-chain property:", err);
      toast.error(
        err?.reason || err?.message || "Unable to load the property.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTransferOwnership = async () => {
    const validatedId = getValidatedPropertyId();
    if (validatedId === null) return;
    if (!ethers.isAddress(newOwner)) {
      toast.error("Enter a valid wallet address.");
      return;
    }

    try {
      setIsProcessing(true);
      const { contract } = await getEthereumContract();
      const tx = await contract.transferOwnership(validatedId, newOwner);
      await tx.wait();
      setOnChainProperty((current) =>
        current ? { ...current, owner: newOwner } : current,
      );
      toast.success("Property ownership transferred successfully.");
    } catch (err: any) {
      console.error("Ownership transfer failed:", err);
      toast.error(
        err?.reason || err?.message || "Unable to transfer ownership.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const disconnectWallet = () => {
    setAccount(null);
    setOnChainProperty(null);
    setTxHash(null);
    toast.success("Wallet disconnected from this app.");
  };

  useSEO({
    title: property
      ? `${property.title} - ${property.location}`
      : "Property Details",
    description: property
      ? `${property.title} in ${property.location}. ${property.beds} beds, ${property.baths} baths, ${property.sqm} sqm. ${property.type}.`
      : "View property details on REChain.",
  });

  useEffect(() => {
    const fetchProperty = async () => {
      if (!id) return;
      try {
        setLoading(true);
        setError(null);

        if (import.meta.env.VITE_USE_MOCK_DATA === "true") {
          const mockProperty = mockProperties.find((item) => item._id === id);
          setProperty(mockProperty ?? mockProperties[0]);
          setLoading(false);
          return;
        }

        const { data } = await propertiesAPI.getById(id);
        if (data.success && data.property) {
          setProperty(data.property);
        } else {
          setError("Property not found");
        }
      } catch (err: any) {
        console.error("Failed to fetch property:", err);
        setError("Failed to load property details. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchProperty();
  }, [id]);

  const getStatus = (
    availability: string,
  ): "available" | "sold" | "pending" => {
    switch (availability?.toLowerCase()) {
      case "sold":
        return "sold";
      case "pending":
        return "pending";
      default:
        return "available";
    }
  };

  if (loading) {
    return (
      <div className="bg-white min-h-screen">
        <Navbar />
        <LoadingState message="Loading property details..." />
        <SimpleFooter />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="bg-white min-h-screen">
        <Navbar />
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <span className="material-icons text-5xl text-[#D4755B] mb-4">
              error_outline
            </span>
            <p className="font-manrope text-xl text-[#374151] mb-4">
              {error || "Property not found"}
            </p>
            <Link
              to="/properties"
              className="bg-[#D4755B] text-white font-manrope font-bold px-8 py-3 rounded-lg hover:bg-[#B86851] transition-all inline-block"
            >
              Back to Properties
            </Link>
          </div>
        </div>
        <SimpleFooter />
      </div>
    );
  }

  const cityParts = property.location.split(",").map((s) => s.trim());
  const city =
    cityParts.length >= 3
      ? cityParts[cityParts.length - 2]
      : cityParts.length === 2
        ? cityParts[0]
        : cityParts[0];

  const parseAmenities = (amenities: string[]): string[] => {
    if (!amenities || amenities.length === 0) return [];
    if (
      amenities.length === 1 &&
      typeof amenities[0] === "string" &&
      amenities[0].startsWith("[")
    ) {
      try {
        const parsed = JSON.parse(amenities[0]);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        /* fall through */
      }
    }
    return amenities;
  };

  return (
    <div className="bg-white min-h-screen">
      <StructuredData
        type="property"
        data={{
          title: property.title,
          description: property.description,
          location: city,
          region: cityParts[cityParts.length - 1] || "",
          price: property.price,
          sqm: property.sqm,
          beds: property.beds,
          baths: property.baths,
          image: property.image?.[0],
        }}
      />

      <Navbar />

      <PropertyBreadcrumb city={city} propertyName={property.title} />

      <PropertyHeroImage image={property.image?.[0]} />

      <PropertyHeader
        status={getStatus(property.availability)}
        refNumber={`#${property._id.slice(-8).toUpperCase()}`}
        name={property.title}
        location={property.location}
        price={formatPrice(property.price)}
        beds={property.beds}
        baths={property.baths}
        sqm={property.sqm}
      />

      {/* Main Content Area */}
      <div className="bg-[#F2EFE9] py-12">
        <div className="max-w-[1280px] mx-auto px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Main Content & Web3 Panel */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white border border-[#E6E0DA] rounded-2xl p-8 shadow-sm">
                <PropertyAbout description={property.description} />
                <PropertyAmenities
                  amenities={parseAmenities(property.amenities)}
                />
                <PropertyLocation
                  location={property.location}
                  propertyName={property.title}
                  googleMapLink={property.googleMapLink}
                />
              </div>

              {/* Web3 interaction panel */}
              <div className="bg-white border border-[#E6E0DA] rounded-2xl p-8 shadow-sm">
                <h3 className="font-manrope font-bold text-xl text-[#374151] mb-4">
                  Blockchain Verification (Polygon Amoy)
                </h3>

                {!account ? (
                  <button
                    onClick={connectWallet}
                    className="inline-flex items-center justify-center bg-[#374151] text-white font-manrope font-bold px-7 py-3 rounded-lg hover:bg-[#1f2937] transition-all"
                  >
                    Connect MetaMask
                  </button>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                      Connected wallet:{" "}
                      <span className="font-mono text-xs">{account}</span>
                    </p>
                    <button
                      onClick={handleRegisterOnChain}
                      disabled={isProcessing}
                      className="bg-[#D4755B] text-white font-manrope font-bold px-6 py-3 rounded-lg hover:bg-[#B86851] disabled:opacity-50 transition-all"
                    >
                      {isProcessing
                        ? "Processing on the blockchain..."
                        : "Register Property On-Chain"}
                    </button>
                    {txHash && (
                      <p className="text-xs text-green-600 mt-2">
                        Transaction confirmed:{" "}
                        <a
                          href={`https://amoy.polygonscan.com/tx/${txHash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
                        >
                          View on Polygonscan
                        </a>
                      </p>
                    )}

                    <button
                      onClick={disconnectWallet}
                      className="inline-flex items-center justify-center px-4 py-2 text-sm text-gray-500 underline hover:text-gray-800"
                    >
                      Disconnect Wallet
                    </button>

                    <div className="border-t border-[#E6E0DA] pt-4 space-y-3">
                      <h4 className="font-manrope font-bold text-base text-[#374151]">
                        Read and Manage On-Chain Property
                      </h4>
                      <label className="block text-sm text-gray-600">
                        Property ID
                        <input
                          type="number"
                          min="1"
                          value={propertyId}
                          onChange={(event) =>
                            setPropertyId(event.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-[#E6E0DA] px-3 py-2 text-sm"
                        />
                      </label>
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={handleGetProperty}
                          disabled={isProcessing}
                          className="border border-[#374151] text-[#374151] font-manrope font-bold px-4 py-2 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-all"
                        >
                          Get Property
                        </button>
                      </div>

                      <label className="block text-sm text-gray-600">
                        New owner wallet address
                        <input
                          type="text"
                          value={newOwner}
                          onChange={(event) => setNewOwner(event.target.value)}
                          placeholder="0x..."
                          className="mt-1 w-full rounded-lg border border-[#E6E0DA] px-3 py-2 text-sm font-mono"
                        />
                      </label>
                      <button
                        onClick={handleTransferOwnership}
                        disabled={isProcessing}
                        className="bg-[#374151] text-white font-manrope font-bold px-4 py-2 rounded-lg hover:bg-[#1f2937] disabled:opacity-50 transition-all"
                      >
                        Transfer Ownership
                      </button>

                      {onChainProperty && (
                        <div className="rounded-lg bg-[#F2EFE9] p-4 text-sm text-[#374151] space-y-1">
                          <p>
                            <strong>ID:</strong> {onChainProperty.id}
                          </p>
                          <p>
                            <strong>Address:</strong>{" "}
                            {onChainProperty.propertyAddress}
                          </p>
                          <p className="break-all">
                            <strong>Owner:</strong> {onChainProperty.owner}
                          </p>
                          <p>
                            <strong>Price:</strong> {onChainProperty.price} ETH
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Schedule Viewing Sidebar */}
            <div className="lg:col-span-1">
              <ScheduleViewingCard
                property={{ name: property.title, id: property._id }}
              />
            </div>
          </div>
        </div>
      </div>

      <SimpleFooter />
    </div>
  );
};

export default PropertyDetailsPage;
