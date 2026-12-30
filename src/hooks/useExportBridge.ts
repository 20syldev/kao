import { useEffect, useEffectEvent } from "react";

import type { ExportPayload } from "@/types/avatar";

/**
 * Exposes the functions the patched MAIN.swf calls through ExternalInterface when the user
 * saves: kaoExportScale() for the export scale and kaoExport() with the rendered pixels. The
 * engine also calls kaoExportTransparent() to know whether to leave the background out.
 *
 * @param scale - Export scale returned to the SWF, read at call time
 * @param transparent - Whether the chosen format is transparent, read at call time
 * @param onExport - Receives each export payload, outside of the Flash call
 */
export function useExportBridge(
    scale: number,
    transparent: boolean,
    onExport: (payload: ExportPayload) => void,
) {
    const currentScale = useEffectEvent(() => scale);
    const currentTransparent = useEffectEvent(() => transparent);
    const handleExport = useEffectEvent(onExport);

    useEffect(() => {
        window.kaoExportScale = () => currentScale();
        window.kaoExportTransparent = () => currentTransparent();
        window.kaoExport = (payload) => {
            // Flash blocks until this returns: decode on the next task instead
            setTimeout(() => handleExport(payload), 0);

            return true;
        };

        // The engine calls popup() to open pages of a website this app does not have
        window.popup = () => {};

        return () => {
            delete window.kaoExport;
            delete window.kaoExportScale;
            delete window.kaoExportTransparent;
            delete window.popup;
        };
    }, []);
}
