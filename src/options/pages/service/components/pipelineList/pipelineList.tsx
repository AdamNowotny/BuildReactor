import { CIPipeline, CIPipelineList } from 'common/types';
import React, { useState } from 'react';
import {
    Badge,
    Card,
    Col,
    Collapse,
    Form,
    OverlayTrigger,
    Row,
    Tooltip,
} from 'react-bootstrap';
import './pipelineList.css';

export default ({
    pipelines,
    filter,
    selectedItems = [],
    onChanged,
}: {
    pipelines?: CIPipelineList;
    filter?: string;
    selectedItems?: string[];
    onChanged?: (selected: string[]) => void;
}) => {
    if (!pipelines) return null;
    let updatedSelected = [...selectedItems];
    const selectPipeline = (id: string, checked: boolean) => {
        if (checked && updatedSelected.includes(id)) return updatedSelected;
        const newSelected = checked
            ? [...updatedSelected, id]
            : updatedSelected.filter(item => item !== id);
        updatedSelected = newSelected;
        return updatedSelected;
    };

    const handleChanged = (id: string, checked: boolean) => {
        selectPipeline(id, checked);
        if (onChanged) onChanged(updatedSelected);
    };
    const handleAllChanged = (ids: string[], checked: boolean) => {
        ids.forEach(id => selectPipeline(id, checked));
        if (onChanged) onChanged(updatedSelected);
    };
    const groups = Map.groupBy(pipelines.items, ({ group }) => group ?? '');
    const groupNames: string[] = Array.from(groups.keys());
    return (
        <div>
            {groupNames.map((key: string) => {
                const groupItems = groups.get(key) ?? [];
                return (
                    <GroupPanel
                        key={key}
                        name={key}
                        items={groupItems}
                        selectedItems={selectedItems}
                        filter={filter}
                        defaultOpen={groupNames.length === 1}
                        onChanged={handleChanged}
                        onAllChanged={handleAllChanged}
                    />
                );
            })}
        </div>
    );
};

const GroupPanel = ({
    name,
    items,
    filter,
    selectedItems = [],
    defaultOpen,
    onChanged,
    onAllChanged,
}: {
    name: string;
    items: CIPipeline[];
    filter?: string;
    selectedItems?: string[];
    defaultOpen?: boolean;
    onChanged: (id: string, checked: boolean) => void;
    onAllChanged: (ids: string[], checked: boolean) => void;
}) => {
    const filteredItems = items.filter((item: CIPipeline) =>
        filter ? item.name.toLowerCase().includes(filter.toLowerCase()) : true,
    );
    const allVisibleChecked = filteredItems.every(item =>
        selectedItems.includes(item.id),
    );
    const someVisibleChecked = filteredItems.some(item =>
        selectedItems.includes(item.id),
    );
    // hooks must run before the early return below
    const [open, setOpen] = useState(defaultOpen ?? someVisibleChecked);
    if (filteredItems.length === 0) return null;
    if (!open && filter) setOpen(true);

    const checkAll = e => {
        onAllChanged(
            filteredItems.map(item => item.id),
            e.target.checked,
        );
    };

    return (
        <Card className="mb-3">
            <Card.Header>
                <GroupHeader
                    name={name}
                    allChecked={allVisibleChecked}
                    onAllChecked={checkAll}
                    onClick={() => {
                        setOpen(!open);
                    }}
                    itemsCount={filteredItems.length}
                    totalCount={items.length}
                    filter={!!filter}
                />
            </Card.Header>
            <Collapse in={open}>
                <div>
                    <Card.Body>
                        <Form>
                            {filteredItems.map(pipeline => (
                                <PipelineListItem
                                    key={pipeline.id}
                                    pipeline={pipeline}
                                    checked={selectedItems.includes(pipeline.id)}
                                    onChanged={onChanged}
                                    filter={filter}
                                />
                            ))}
                        </Form>
                    </Card.Body>
                </div>
            </Collapse>
        </Card>
    );
};

const GroupHeader = ({
    name,
    allChecked,
    onAllChecked,
    onClick,
    itemsCount,
    totalCount,
    filter,
}: {
    name: string;
    allChecked: boolean;
    onAllChecked: (any) => void;
    onClick?: () => void;
    itemsCount?: number;
    totalCount?: number;
    filter?: boolean;
}) => {
    return (
        <Row style={{ cursor: 'pointer' }}>
            <Col xs="auto">
                <Form.Check
                    type={'checkbox'}
                    checked={allChecked}
                    onChange={onAllChecked}
                />
            </Col>
            <Col onClick={onClick}>
                <span className="group-name">{name || 'Projects'}</span>
            </Col>
            <Col xs="auto">
                <OverlayTrigger
                    placement="bottom"
                    overlay={
                        <Tooltip id="count-tooltip">
                            Visible / All projects in group
                        </Tooltip>
                    }
                >
                    <Badge className="filter-count badge" bg="dark">
                        {filter && <span>{itemsCount} /</span>}
                        {totalCount}
                    </Badge>
                </OverlayTrigger>
            </Col>
        </Row>
    );
};

const PipelineListItem = ({
    pipeline,
    checked,
    onChanged,
    filter,
}: {
    pipeline: CIPipeline;
    checked: boolean;
    onChanged: (id: string, isChecked: boolean) => void;
    filter?: string;
}) => {
    return (
        <Form.Group key={pipeline.id}>
            <Row>
                <Col sm="auto">
                    <Form.Check
                        type={'checkbox'}
                        checked={checked}
                        onChange={e => {
                            onChanged(pipeline.id, e.target.checked);
                        }}
                    />
                </Col>
                <Col>
                    <Form.Label
                        className={pipeline.isDisabled ? 'text-body-secondary' : ''}
                    >
                        <p>
                            <HighlightedName name={pipeline.name} filter={filter} />
                        </p>
                    </Form.Label>
                </Col>
                <Col sm="auto">
                    {pipeline.isDisabled && (
                        <Badge className="badge" bg="secondary">
                            Disabled
                        </Badge>
                    )}
                </Col>
            </Row>
        </Form.Group>
    );
};

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// split with a capture group keeps the matches: odd indexes are the matched parts
export const splitMatches = (name: string, filter?: string) => {
    if (!filter) return [{ isMatch: false, text: name }];
    const pattern = new RegExp(`(${escapeRegExp(filter)})`, 'gi');
    return name
        .split(pattern)
        .map((text, index) => ({ isMatch: index % 2 === 1, text }))
        .filter(part => part.text !== '');
};

const HighlightedName = ({ name, filter }: { name: string; filter?: string }) => (
    <>
        {splitMatches(name, filter).map((part, i) =>
            part.isMatch ? (
                <span key={i} className="ui-match">
                    {part.text}
                </span>
            ) : (
                part.text
            ),
        )}
    </>
);
