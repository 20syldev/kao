"use client";

import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Keys of the facts listed in the dialog, in reading order
const FACTS = ["storage", "upload", "tracking", "host"] as const;

/**
 * Icon button of the header that states the privacy promise in a tooltip and opens a dialog with
 * the details: what stays in the browser and what a web server still sees. The dialog is what
 * makes the button useful on touch screens, where tooltips do not open on tap. Closing the dialog
 * gives the focus back to the button: the tooltip only follows a keyboard focus, so that it does
 * not stay on screen after a click or a tap.
 */
export function PrivacyHint() {
    const t = useTranslations("header.privacy");

    return (
        <Dialog>
            <Tooltip>
                <TooltipTrigger
                    asChild
                    onFocus={(event) => {
                        if (!event.target.matches(":focus-visible")) event.preventDefault();
                    }}
                >
                    <DialogTrigger asChild>
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label={t("label")}
                            className="comic-lift border-2 shadow-comic-sm"
                        >
                            <ShieldCheck aria-hidden="true" />
                        </Button>
                    </DialogTrigger>
                </TooltipTrigger>
                <TooltipContent>{t("tip")}</TooltipContent>
            </Tooltip>
            <DialogContent className="border-2 shadow-comic-lg sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="font-display text-title">{t("title")}</DialogTitle>
                    <DialogDescription>{t("description")}</DialogDescription>
                </DialogHeader>
                <ul className="grid gap-3 text-sm">
                    {FACTS.map((fact) => (
                        <li key={fact} className="flex gap-3">
                            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                            {t(`facts.${fact}`)}
                        </li>
                    ))}
                </ul>
            </DialogContent>
        </Dialog>
    );
}
