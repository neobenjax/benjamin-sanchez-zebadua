import React from "react";
import {
  getParsedHeaderFragment,
  getParsedFooterFragment,
  getParsedComingSoonFragment,
} from "@/lib/fragments";
import FragmentHeader from "./FragmentHeader";
import FragmentFooter from "./FragmentFooter";
import FragmentComingSoon from "./FragmentComingSoon";

interface ServerFragmentHeaderProps {
  fallback?: React.ReactNode;
}

interface ServerFragmentFooterProps {
  fallback?: React.ReactNode;
}

interface ServerFragmentComingSoonProps {
  fallback?: React.ReactNode;
}

export function HeaderFragment({ fallback }: ServerFragmentHeaderProps) {
  let headerAst: ReturnType<typeof getParsedHeaderFragment>;
  try {
    headerAst = getParsedHeaderFragment();
  } catch (error) {
    console.error("Failed to render HeaderFragment:", error);
    return fallback ? <>{fallback}</> : null;
  }
  return <FragmentHeader ast={headerAst} />;
}

export function FooterFragment({ fallback }: ServerFragmentFooterProps) {
  let footerAst: ReturnType<typeof getParsedFooterFragment>;
  try {
    footerAst = getParsedFooterFragment();
  } catch (error) {
    console.error("Failed to render FooterFragment:", error);
    return fallback ? <>{fallback}</> : null;
  }
  return <FragmentFooter ast={footerAst} />;
}

export function ComingSoonFragment({ fallback }: ServerFragmentComingSoonProps) {
  let ast: ReturnType<typeof getParsedComingSoonFragment>;
  try {
    ast = getParsedComingSoonFragment();
  } catch (error) {
    console.error("Failed to render ComingSoonFragment:", error);
    return fallback ? <>{fallback}</> : null;
  }
  return <FragmentComingSoon ast={ast} />;
}

export { FragmentHeader, FragmentFooter, FragmentComingSoon };
