# Immich node

An n8n community node that lets a workflow work with a self-hosted Immich photo and video library.

## Language

**Asset**:
One photo or video stored in Immich.
_Avoid_: File, media item, photo (when videos are included)

**Resource**:
One kind of Immich object the node works on, such as Album, Tag or Shared Link; the first choice a user makes in the node.
_Avoid_: Entity, object type

**Operation**:
One action on a Resource, such as Add Assets or Merge; the second choice a user makes in the node.
_Avoid_: Action, endpoint, method

**Bulk ID operation**:
An Operation that sends a list of IDs in one request and gets back one Per-ID result for each ID. Album and Shared Link Add/Remove Assets, Tag/Untag Assets, and Person Merge are Bulk ID operations; Asset Delete is not.
_Avoid_: Batch operation, bulk endpoint, membership operation

**Per-ID result**:
The success or failure Immich reports for a single ID within a Bulk ID operation. A `duplicate` result (the ID was already there) counts as success.
_Avoid_: Item result, bulk response entry
