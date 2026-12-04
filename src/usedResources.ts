/**
 * Reports the TCP port of the webhook server to js-controller (from 8.0 on), which lists the ports used by the
 * instances of a host (`system.host.<host>.usedResources.tcpPort`), so admin shows which ports are occupied.
 *
 * The adapter declares its resources itself (`common.declareUsedResources: true`). Otherwise js-controller would
 * take `native.port` as occupied, also in the polling mode, in which the adapter opens no port at all. In the
 * webhook mode, the port the server really got is reported: with "find next port", it can be another one.
 *
 * Older js-controllers do not have these functions, then nothing is reported.
 */

/** Feature of js-controller, which keeps the registry of the used resources (since 8.0) */
const USED_RESOURCES_FEATURE = 'CONTROLLER_USED_RESOURCES';

/** A TCP port as js-controller stores it */
interface TcpPortData {
    port: number;
    bind?: string;
}

/** The functions of js-controller 8, which are not in the types of the older versions */
interface ResourceAdapter {
    registerUsedResource?: (type: 'tcpPort', data: TcpPortData) => Promise<void>;
    supportsFeature?: (feature: string) => boolean;
}

/**
 * Registers the port the webhook server listens on as used by this instance.
 *
 * @param adapter the adapter instance
 * @param port the port the server listens on
 * @param bind the address the server is bound to
 * @returns true if the port was registered, false if js-controller does not support it or refused it
 */
export async function registerTcpPort(adapter: ioBroker.Adapter, port: number, bind?: string): Promise<boolean> {
    const resourceAdapter = adapter as unknown as ResourceAdapter;
    // A js-controller without the registry would not answer at all, so the call would only wait for its timeout
    if (
        typeof resourceAdapter.registerUsedResource !== 'function' ||
        typeof resourceAdapter.supportsFeature !== 'function' ||
        !resourceAdapter.supportsFeature.call(adapter, USED_RESOURCES_FEATURE)
    ) {
        return false;
    }
    const data: TcpPortData = { port };
    if (bind?.trim()) {
        data.bind = bind.trim();
    }
    try {
        await resourceAdapter.registerUsedResource.call(adapter, 'tcpPort', data);
        return true;
    } catch (err: unknown) {
        // only an overview for the user, the server works without it
        adapter.log.warn(`Cannot report the used port ${port} to js-controller: ${(err as Error).message}`);
        return false;
    }
}
