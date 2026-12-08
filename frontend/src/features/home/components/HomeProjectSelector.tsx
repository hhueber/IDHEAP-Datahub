import type { ProjectBrief } from "@/features/home/services/homeApi";
import { DropdownList } from "@/utils/DropdownList";
import { useTranslation } from "react-i18next";

type Props = {
    projects: ProjectBrief[];
    valueUid: number | null;
    onChange: (uid: number | null) => void;
};

const NO_PROJECT_SELECTED = -1;

export default function HomeProjectSelector({
    projects,
    valueUid,
    onChange,
}: Props) {
    const { t } = useTranslation();

    const noOption: ProjectBrief = {
        uid: NO_PROJECT_SELECTED,
        name: t("home.noProjects"),
    };

    const items = [noOption, ...projects];
    // null -> rien de sélectionné, le placeholder "Choisir un projet" s'affiche
    const selected =
        valueUid == null
            ? null
            : (projects.find((p) => p.uid === valueUid) ?? null);

    return (
        <div className="w-full">
            <DropdownList
                items={items}
                selected={selected}
                onSelect={(p) =>
                    onChange(p.uid == NO_PROJECT_SELECTED ? null : p.uid)
                }
                labelFor={(p) => p.name}
                keyFor={(p) => p.uid}
                isSelected={(item, sel) => item.uid === sel?.uid}
                placeholder={t("home.chooseProject")}
            />
        </div>
    );
}
