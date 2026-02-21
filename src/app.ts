import { buildApplication, buildRouteMap } from "@stricli/core";
import { buildInstallCommand, buildUninstallCommand } from "@stricli/auto-complete";
import { name, version, description } from "../package.json";
import { itemsRoutes } from "./commands/items/commands";
import { occurrencesRoutes } from "./commands/occurrences/commands";
import { projectsRoutes } from "./commands/projects/commands";
import { deploysRoutes } from "./commands/deploys/commands";
import { environmentsRoutes } from "./commands/environments/commands";
import { usersRoutes } from "./commands/users/commands";

const routes = buildRouteMap({
    routes: {
        items: itemsRoutes,
        occurrences: occurrencesRoutes,
        projects: projectsRoutes,
        deploys: deploysRoutes,
        environments: environmentsRoutes,
        users: usersRoutes,
        install: buildInstallCommand("rollbar-cli", { bash: "__rollbar-cli_bash_complete" }),
        uninstall: buildUninstallCommand("rollbar-cli", { bash: true }),
    },
    docs: {
        brief: description,
        hideRoute: {
            install: true,
            uninstall: true,
        },
    },
});

export const app = buildApplication(routes, {
    name,
    versionInfo: {
        currentVersion: version,
    },
});
