"use client";

import dynamic from "next/dynamic";

// Dynamic import in a client boundary keeps v1 Footer (framer-motion + lucide-react) out of / first-load JS while preserving SSR on 404
const DynamicFooter = dynamic(() => import("@/components/Footer"));

export default DynamicFooter;
