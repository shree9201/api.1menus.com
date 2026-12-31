<?php
$pageName = basename(__FILE__, '.php');
APIInfoPageStart($pageName, "Retrieves all available device IDs against staff id.");
?>
<tbody>
    <tr>
        <td>Endpoint</td>
        <td><code><?php echo $pageName; ?></code></td>
    </tr>
    <tr>
        <td>Method</td>
        <td><strong>POST</strong></td>
    </tr>
    <tr>
        <td>Request</td>
        <td>
            <details>
                <summary><strong>Sample Request</strong></summary>
                <pre>
{
  "id":5  
}
</pre>
            </details>
        </td>
    </tr>
    <tr>
        <td>Response</td>
        <td>
            <details>
                <summary><strong>Sample response</strong></summary>
                <pre>
{
    "status": true,
    "value": [
        {
            "id": "15",
            "sq": "2",
            "title": "Sandwich",
            "subTitle": null,
            "img": "https://dashboard.1menus.com/media/images/photo_151026091058.jpeg",
            "vegType": null,
            "menu_type": "",
            "group_id": null,
            "userId": "5",
            "collapse": "YES",
            "open_time": "all",
            "close_time": "all",
            "isAllTime": "YES",
            "slot1_open_time": null,
            "slot1_close_time": null,
            "slot2_open_time": null,
            "slot2_close_time": null,
            "status": "YES",
            "created_date": "2026-10-15 09:19:20",
            "updated_date": null
        }]}
</pre>
            </details>
        </td>
    </tr>
</tbody>
<?php APIInfoPageEnd(); ?>