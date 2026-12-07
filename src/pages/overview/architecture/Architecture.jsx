import React, { useState, useCallback } from "react";

import FolderLayout from "../../../components/layout/sections/FolderLayout";
import CodeLayout from "../../../components/layout/sections/CodeLayout";

import { APPDATA, SETTINGS_LIST } from "../../../utils/apiData";
import INITIAL_FILES_DATA from "./codeData.json";

const Architecture = () => {
    const [selectedProject, setSelectedProject] = useState(null);

    const handleOpenStructure = useCallback((project) => {
        setSelectedProject(project);
    }, []);

    const handleBack = useCallback(() => {
        setSelectedProject(null);
    }, []);

    if (selectedProject) {
        return (
            <CodeLayout
                key={selectedProject.id}
                initialFiles={selectedProject.files || INITIAL_FILES_DATA}
                project={selectedProject}
                onBack={handleBack}
            />
        );
    }

    return (
        <FolderLayout
            sidebarTitle="Configuration"
            items={APPDATA}
            defaultSelectedItemId={APPDATA[0]?.id}
            settingsList={SETTINGS_LIST}
            onDetailClick={handleOpenStructure}
        />
    );
};

export default React.memo(Architecture);
